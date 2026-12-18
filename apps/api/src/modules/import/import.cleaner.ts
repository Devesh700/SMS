import { IMPORT_CONFIG, FieldConfig } from "./import.config";

export interface RowValidationResult {
  rowNumber: number;
  raw: Record<string, string>;
  cleaned: Record<string, string>;
  status: "VALID" | "CLEANED" | "WARNING" | "ERROR";
  changes: string[];
  errors: Array<{ column: string; message: string }>;
  warnings: Array<{ column: string; message: string }>;
}

export class ImportCleaner {
  /**
   * Stateful CSV Line Parser that handles quotes, escaped quotes, and commas inside quotes.
   */
  parseCsvLine(line: string): string[] {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++; // skip escaped quote
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result.map((cell) => cell.replace(/^"|"$/g, "").trim());
  }

  /**
   * Resilient CSV parser: ignores empty lines, pads missing columns, recovers extra columns when possible.
   */
  parseCsvResilient(rawCsv: string): {
    headers: string[];
    rows: Array<{ rowNumber: number; values: Record<string, string>; hasStructuralError?: boolean; structuralErrorMsg?: string }>;
  } {
    const lines = rawCsv.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length === 0) return { headers: [], rows: [] };

    const rawHeaders = this.parseCsvLine(lines[0]);
    const headers = rawHeaders.map((h, i) => h || `Column_${i + 1}`);
    const rows: Array<{ rowNumber: number; values: Record<string, string>; hasStructuralError?: boolean; structuralErrorMsg?: string }> = [];

    for (let i = 1; i < lines.length; i++) {
      const lineStr = lines[i].trim();
      if (!lineStr) continue;

      const rawTokens = this.parseCsvLine(lineStr);
      const rowNumber = i + 1; // 1-indexed (line 1 is header)

      // Skip fully blank rows
      const isBlank = rawTokens.every((t) => t.length === 0);
      if (isBlank) continue;

      let finalTokens = [...rawTokens];
      let hasStructuralError = false;
      let structuralErrorMsg: string | undefined;

      // Handle unescaped commas / extra columns
      if (rawTokens.length > headers.length) {
        // Attempt recovery by merging trailing extra tokens into last column
        const diff = rawTokens.length - headers.length;
        const mainTokens = rawTokens.slice(0, headers.length - 1);
        const mergedLastToken = rawTokens.slice(headers.length - 1).join(", ");
        finalTokens = [...mainTokens, mergedLastToken];
      }

      // Handle missing trailing columns
      while (finalTokens.length < headers.length) {
        finalTokens.push("");
      }

      const rowValues: Record<string, string> = {};
      headers.forEach((h, index) => {
        rowValues[h] = finalTokens[index] || "";
      });

      rows.push({
        rowNumber,
        values: rowValues,
        hasStructuralError,
        structuralErrorMsg,
      });
    }

    return { headers, rows };
  }

  /**
   * Normalizes header strings for fuzzy matching
   */
  normalizeHeader(header: string): string {
    return header
      .toLowerCase()
      .replace(/[^a-z0-9]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  /**
   * Fuzzy auto-suggests column mappings and detects single "Full Name" columns.
   */
  autoSuggestMapping(headers: string[], module: string): { mapping: Record<string, string>; splitFullNameDetected: boolean } {
    const moduleConfig = IMPORT_CONFIG[module];
    if (!moduleConfig) return { mapping: {}, splitFullNameDetected: false };

    const suggested: Record<string, string> = {};
    const normalizedHeaders = headers.map((h) => ({ original: h, clean: this.normalizeHeader(h) }));

    let fullNameHeaderOriginal: string | null = null;
    const fullNameMatch = normalizedHeaders.find((h) =>
      ["full name", "name", "student name", "applicant name", "teacher name"].includes(h.clean)
    );
    if (fullNameMatch) {
      fullNameHeaderOriginal = fullNameMatch.original;
    }

    moduleConfig.fields.forEach((field) => {
      const match = normalizedHeaders.find((h) => {
        if (this.normalizeHeader(field.key) === h.clean) return true;
        if (this.normalizeHeader(field.label) === h.clean) return true;
        return field.aliases.some((alias) => this.normalizeHeader(alias) === h.clean);
      });

      if (match) {
        suggested[field.key] = match.original;
      }
    });

    // Check if firstName / lastName missing but Full Name is present
    let splitFullNameDetected = false;
    if (fullNameHeaderOriginal && (!suggested["firstName"] || !suggested["lastName"])) {
      splitFullNameDetected = true;
      if (!suggested["firstName"]) suggested["firstName"] = fullNameHeaderOriginal;
      if (!suggested["lastName"]) suggested["lastName"] = fullNameHeaderOriginal;
    }

    return { mapping: suggested, splitFullNameDetected };
  }

  /**
   * Normalizes text casing to Title Case while preserving valid mixed-case (McDonald, O'Connor)
   */
  toTitleCase(str: string): string {
    if (!str) return "";
    // If string is already mixed case (not all UPPER or all lower), preserve it
    if (str !== str.toUpperCase() && str !== str.toLowerCase()) {
      return str.trim().replace(/\s+/g, " ");
    }
    return str
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ")
      .replace(/(?:^|\s|-|')\S/g, (char) => char.toUpperCase());
  }

  /**
   * Normalizes phone numbers, formats country code, flags trailing junk as warnings
   */
  normalizePhone(rawPhone: string): { phone: string; warning?: string } {
    if (!rawPhone) return { phone: "" };

    const trimmed = rawPhone.trim();
    // Check for trailing junk (e.g. "9876543210 x2" or "9876543210 (mother)")
    const junkMatch = trimmed.match(/^(\+?\d[\d\s\-\(\)\.]{7,15})(?:\s*(?:x|ext|#|\().*)$/i);
    let targetStr = trimmed;
    let warning: string | undefined;

    if (junkMatch) {
      targetStr = junkMatch[1];
      warning = `Phone value contained trailing notes '${trimmed.slice(targetStr.length).trim()}', cleaned to '${targetStr.trim()}'`;
    }

    // Strip non-digits except leading +
    const isInternational = targetStr.startsWith("+");
    const digitsOnly = targetStr.replace(/\D/g, "");

    if (digitsOnly.length === 0) {
      return { phone: "", warning: "Invalid phone number format" };
    }

    let normalized = digitsOnly;
    if (isInternational) {
      normalized = `+${digitsOnly}`;
    } else if (digitsOnly.length === 10) {
      normalized = `+91${digitsOnly}`;
    } else if (digitsOnly.length === 11 && digitsOnly.startsWith("0")) {
      normalized = `+91${digitsOnly.slice(1)}`;
    } else if (digitsOnly.length === 12 && digitsOnly.startsWith("91")) {
      normalized = `+${digitsOnly}`;
    } else {
      normalized = `+${digitsOnly}`;
    }

    return { phone: normalized, warning };
  }

  /**
   * Applies cleaning and validation rules for a single row.
   */
  cleanAndValidateRow(
    rowNumber: number,
    rowValues: Record<string, string>,
    mapping: Record<string, string>,
    module: string,
    existingDbKeys: Set<string>,
    fileKeysSeen: Map<string, number>,
    hasStructuralError?: boolean,
    structuralErrorMsg?: string
  ): RowValidationResult {
    const moduleConfig = IMPORT_CONFIG[module];
    const cleaned: Record<string, string> = {};
    const changes: string[] = [];
    const errors: Array<{ column: string; message: string }> = [];
    const warnings: Array<{ column: string; message: string }> = [];

    if (hasStructuralError && structuralErrorMsg) {
      errors.push({ column: "_structure", message: structuralErrorMsg });
    }

    if (!moduleConfig) {
      return {
        rowNumber,
        raw: rowValues,
        cleaned: rowValues,
        status: "ERROR",
        changes: [],
        errors: [{ column: "_module", message: `Unknown import module '${module}'` }],
        warnings: [],
      };
    }

    // Check if firstName and lastName both map to the same column (Full Name split scenario)
    const firstNameMappedCol = mapping["firstName"];
    const lastNameMappedCol = mapping["lastName"];
    const isSplitFullName = firstNameMappedCol && lastNameMappedCol && firstNameMappedCol === lastNameMappedCol;

    if (isSplitFullName) {
      const rawFullName = (rowValues[firstNameMappedCol] || "").trim();
      if (rawFullName) {
        const parts = rawFullName.split(/\s+/);
        const fname = parts[0] || "";
        const lname = parts.slice(1).join(" ") || (module === "student" ? "Student" : "Teacher");
        cleaned["firstName"] = this.toTitleCase(fname);
        cleaned["lastName"] = this.toTitleCase(lname);
        changes.push(`Split full name '${rawFullName}' into firstName: '${cleaned["firstName"]}' and lastName: '${cleaned["lastName"]}'`);
      }
    }

    // Process fields according to module config
    moduleConfig.fields.forEach((fieldSpec) => {
      const mappedHeader = mapping[fieldSpec.key];
      let rawVal = mappedHeader ? rowValues[mappedHeader] || "" : "";

      // Skip if already computed via Full Name split
      if (isSplitFullName && (fieldSpec.key === "firstName" || fieldSpec.key === "lastName")) {
        return;
      }

      rawVal = (rawVal || "").trim().replace(/\s+/g, " ");

      if (!rawVal) {
        if (fieldSpec.defaultVal !== undefined) {
          cleaned[fieldSpec.key] = String(fieldSpec.defaultVal);
          changes.push(`Applied default value '${fieldSpec.defaultVal}' for field '${fieldSpec.key}'`);
        } else {
          cleaned[fieldSpec.key] = "";
        }

        if (fieldSpec.required) {
          errors.push({
            column: fieldSpec.key,
            message: `Field '${fieldSpec.label || fieldSpec.key}' is required but is missing or empty`,
          });
        }
        return;
      }

      let val = rawVal;

      // Apply field-type specific transformations
      if (fieldSpec.type === "name") {
        val = this.toTitleCase(rawVal);
        if (val !== rawVal) {
          changes.push(`Normalized name casing '${rawVal}' -> '${val}'`);
        }
      } else if (fieldSpec.type === "phone") {
        const phoneResult = this.normalizePhone(rawVal);
        val = phoneResult.phone;
        if (phoneResult.warning) {
          warnings.push({ column: fieldSpec.key, message: phoneResult.warning });
        }
        if (val !== rawVal) {
          changes.push(`Normalized phone format '${rawVal}' -> '${val}'`);
        }
      } else if (fieldSpec.type === "enum" || fieldSpec.synonyms) {
        const cleanLower = rawVal.toLowerCase().replace(/[^a-z0-9]/g, "");
        if (fieldSpec.synonyms) {
          const matchedSynonym = Object.entries(fieldSpec.synonyms).find(
            ([synKey]) => synKey.toLowerCase().replace(/[^a-z0-9]/g, "") === cleanLower
          );
          if (matchedSynonym) {
            val = matchedSynonym[1];
            if (val !== rawVal) {
              changes.push(`Mapped synonym '${rawVal}' -> '${val}' for field '${fieldSpec.key}'`);
            }
          }
        }
      }

      cleaned[fieldSpec.key] = val;

      // Check Unique Key constraints (duplicate detection)
      if (fieldSpec.uniqueKey && val) {
        const lowerVal = val.toLowerCase();
        if (existingDbKeys.has(lowerVal)) {
          errors.push({
            column: fieldSpec.key,
            message: `Duplicate ${fieldSpec.label || fieldSpec.key} '${val}' already exists in database`,
          });
        } else if (fileKeysSeen.has(lowerVal)) {
          errors.push({
            column: fieldSpec.key,
            message: `Duplicate ${fieldSpec.label || fieldSpec.key} '${val}' detected in file (first seen on row ${fileKeysSeen.get(lowerVal)})`,
          });
        } else {
          fileKeysSeen.set(lowerVal, rowNumber);
        }
      }
    });

    // Check near-duplicate soft warnings for names
    if (cleaned["firstName"]) {
      const nameKey = `${(cleaned["firstName"] || "").toLowerCase()}_${(cleaned["lastName"] || "").toLowerCase()}`;
      if (fileKeysSeen.has(`name_${nameKey}`) && fileKeysSeen.get(`name_${nameKey}`) !== rowNumber) {
        warnings.push({
          column: "firstName",
          message: `Near-duplicate name '${cleaned["firstName"]} ${cleaned["lastName"]}' seen on row ${fileKeysSeen.get(`name_${nameKey}`)}`,
        });
      } else {
        fileKeysSeen.set(`name_${nameKey}`, rowNumber);
      }
    }

    // Determine status
    let status: "VALID" | "CLEANED" | "WARNING" | "ERROR" = "VALID";
    if (errors.length > 0) {
      status = "ERROR";
    } else if (warnings.length > 0) {
      status = "WARNING";
    } else if (changes.length > 0) {
      status = "CLEANED";
    }

    return {
      rowNumber,
      raw: rowValues,
      cleaned,
      status,
      changes,
      errors,
      warnings,
    };
  }
}

export const importCleaner = new ImportCleaner();
