import { importCleaner } from "./import.cleaner";
import { importService } from "./import.service";

describe("Resilient Generic Data Import Engine", () => {
  describe("ImportCleaner - Resilient Parsing & Value Hygiene", () => {
    it("should handle messy headers with fuzzy auto-suggest mapping", () => {
      const headers = ["Full Name", "Adm. No.", "Parent Contact No.", "Qualification / Degree"];
      const { mapping, splitFullNameDetected } = importCleaner.autoSuggestMapping(headers, "student");

      expect(splitFullNameDetected).toBe(true);
      expect(mapping["firstName"]).toBe("Full Name");
      expect(mapping["lastName"]).toBe("Full Name");
      expect(mapping["admissionNo"]).toBe("Adm. No.");
      expect(mapping["guardianPhone"]).toBe("Parent Contact No.");
    });

    it("should split single Full Name column into firstName and lastName", () => {
      const rowValues = {
        "Full Name": "Alexander Hamilton",
        "Adm. No.": "ADM-9001",
      };
      const mapping = {
        firstName: "Full Name",
        lastName: "Full Name",
        admissionNo: "Adm. No.",
      };

      const existingKeys = new Set<string>();
      const fileKeysSeen = new Map<string, number>();

      const result = importCleaner.cleanAndValidateRow(
        2,
        rowValues,
        mapping,
        "student",
        existingKeys,
        fileKeysSeen
      );

      expect(result.status).toBe("CLEANED");
      expect(result.cleaned.firstName).toBe("Alexander");
      expect(result.cleaned.lastName).toBe("Hamilton");
      expect(result.cleaned.admissionNo).toBe("ADM-9001");
    });

    it("should normalize title case names and phone numbers with junk trailing notes", () => {
      const rowValues = {
        "First Name": "beatrix potter",
        "Adm. No.": "ADM-9002",
        Phone: "9876543210 x2",
      };
      const mapping = {
        firstName: "First Name",
        admissionNo: "Adm. No.",
        guardianPhone: "Phone",
      };

      const existingKeys = new Set<string>();
      const fileKeysSeen = new Map<string, number>();

      const result = importCleaner.cleanAndValidateRow(
        3,
        rowValues,
        mapping,
        "student",
        existingKeys,
        fileKeysSeen
      );

      expect(result.status).toBe("WARNING");
      expect(result.cleaned.firstName).toBe("Beatrix Potter");
      expect(result.cleaned.guardianPhone).toBe("+919876543210");
      expect(result.warnings.length).toBeGreaterThan(0);
      expect(result.warnings[0].message).toContain("trailing notes");
    });

    it("should apply synonym maps for teacher qualifications", () => {
      const rowValues = {
        "First Name": "Albert",
        "Last Name": "Einstein",
        Degree: "phd",
      };
      const mapping = {
        firstName: "First Name",
        lastName: "Last Name",
        qualification: "Degree",
      };

      const result = importCleaner.cleanAndValidateRow(
        4,
        rowValues,
        mapping,
        "teacher",
        new Set(),
        new Map()
      );

      expect(result.cleaned.qualification).toBe("Ph.D.");
    });

    it("should detect duplicate admission numbers in file and DB", () => {
      const rowValues = {
        "First Name": "Duplicate",
        "Adm. No.": "ADM-9001",
      };
      const mapping = {
        firstName: "First Name",
        admissionNo: "Adm. No.",
      };

      const existingKeys = new Set<string>(["adm-9001"]);
      const fileKeysSeen = new Map<string, number>();

      const result = importCleaner.cleanAndValidateRow(
        5,
        rowValues,
        mapping,
        "student",
        existingKeys,
        fileKeysSeen
      );

      expect(result.status).toBe("ERROR");
      expect(result.errors.length).toBe(1);
      expect(result.errors[0].message).toContain("already exists in database");
    });

    it("should parse raw CSV line with quoted strings and unescaped commas", () => {
      const rawCsv = `Full Name, Adm No, Qualification
"Einstein, Albert", ADM-101, "Ph.D, Cambridge"
Beatrix Potter, ADM-102, B.Ed`;

      const parsed = importCleaner.parseCsvResilient(rawCsv);
      expect(parsed.headers).toEqual(["Full Name", "Adm No", "Qualification"]);
      expect(parsed.rows.length).toBe(2);
      expect(parsed.rows[0].values["Full Name"]).toBe("Einstein, Albert");
    });
  });
});
