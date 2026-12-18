export interface FieldConfig {
  key: string;
  label: string;
  type: "text" | "name" | "phone" | "code" | "number" | "enum";
  required?: boolean;
  uniqueKey?: boolean;
  defaultVal?: any;
  aliases: string[];
  synonyms?: Record<string, string>;
}

export interface ModuleConfig {
  module: string;
  displayName: string;
  fields: FieldConfig[];
}

export const IMPORT_CONFIG: Record<string, ModuleConfig> = {
  student: {
    module: "student",
    displayName: "Student Directory",
    fields: [
      {
        key: "firstName",
        label: "First Name",
        type: "name",
        required: true,
        aliases: ["first_name", "firstname", "fname", "name", "given_name", "student_name"],
      },
      {
        key: "lastName",
        label: "Last Name",
        type: "name",
        required: false,
        defaultVal: "Student",
        aliases: ["last_name", "lastname", "lname", "surname", "family_name"],
      },
      {
        key: "admissionNo",
        label: "Admission Number",
        type: "code",
        required: true,
        uniqueKey: true,
        aliases: ["admission_no", "adm_no", "enrollment_no", "registration_no", "id", "student_id", "adm_number"],
      },
      {
        key: "guardianName",
        label: "Guardian Name",
        type: "name",
        required: false,
        aliases: ["guardian_name", "parent_name", "father_name", "mother_name", "guardian"],
      },
      {
        key: "guardianPhone",
        label: "Guardian Phone",
        type: "phone",
        required: false,
        aliases: [
          "guardian_phone",
          "parent_phone",
          "parent_contact_no",
          "parent_contact",
          "guardian_contact",
          "phone",
          "mobile",
          "contact",
          "contact_no",
          "phone_number",
        ],
      },
      {
        key: "gender",
        label: "Gender",
        type: "enum",
        required: false,
        aliases: ["gender", "sex"],
        synonyms: {
          m: "Male",
          male: "Male",
          f: "Female",
          female: "Female",
        },
      },
    ],
  },
  teacher: {
    module: "teacher",
    displayName: "Staff & Teacher Registry",
    fields: [
      {
        key: "firstName",
        label: "First Name",
        type: "name",
        required: true,
        aliases: ["first_name", "firstname", "fname", "name", "given_name", "teacher_name"],
      },
      {
        key: "lastName",
        label: "Last Name",
        type: "name",
        required: false,
        defaultVal: "Teacher",
        aliases: ["last_name", "lastname", "lname", "surname"],
      },
      {
        key: "qualification",
        label: "Qualification",
        type: "text",
        required: false,
        aliases: ["degree", "qualification", "education", "highest_qualification"],
        synonyms: {
          phd: "Ph.D.",
          "ph.d": "Ph.D.",
          "ph.d.": "Ph.D.",
          "p.h.d.": "Ph.D.",
          doctorate: "Ph.D.",
          msc: "M.Sc.",
          "m.sc": "M.Sc.",
          "m.sc.": "M.Sc.",
          bed: "B.Ed.",
          "b.ed": "B.Ed.",
          "b.ed.": "B.Ed.",
          ba: "B.A.",
          "b.a": "B.A.",
          ma: "M.A.",
          "m.a": "M.A.",
          btech: "B.Tech",
          "b.tech": "B.Tech",
          mtech: "M.Tech",
          "m.tech": "M.Tech",
        },
      },
      {
        key: "email",
        label: "Email Address",
        type: "text",
        required: false,
        uniqueKey: true,
        aliases: ["email", "email_address", "mail"],
      },
    ],
  },
  book: {
    module: "book",
    displayName: "Library Catalog",
    fields: [
      {
        key: "title",
        label: "Book Title",
        type: "text",
        required: true,
        aliases: ["title", "book_title", "book_name", "name"],
      },
      {
        key: "author",
        label: "Author",
        type: "name",
        required: false,
        defaultVal: "Unknown",
        aliases: ["author", "writer", "author_name"],
      },
      {
        key: "isbn",
        label: "ISBN / Code",
        type: "code",
        required: false,
        uniqueKey: true,
        aliases: ["isbn", "code", "book_code", "isbn_no"],
      },
      {
        key: "totalCopies",
        label: "Total Copies",
        type: "number",
        required: false,
        defaultVal: 1,
        aliases: ["total_copies", "copies", "quantity", "count"],
      },
    ],
  },
  enquiry: {
    module: "enquiry",
    displayName: "Admissions Pipeline",
    fields: [
      {
        key: "applicantName",
        label: "Applicant Name",
        type: "name",
        required: true,
        aliases: ["applicant_name", "name", "student_name", "full_name", "prospect_name"],
      },
      {
        key: "phone",
        label: "Contact Phone",
        type: "phone",
        required: true,
        uniqueKey: true,
        aliases: ["phone", "phone_number", "mobile", "contact", "contact_no"],
      },
      {
        key: "source",
        label: "Source Channel",
        type: "enum",
        required: false,
        defaultVal: "WALK_IN",
        aliases: ["source", "channel", "lead_source", "source_channel"],
        synonyms: {
          walkin: "WALK_IN",
          walk_in: "WALK_IN",
          visit: "WALK_IN",
          website: "WEBSITE",
          web: "WEBSITE",
          online: "WEBSITE",
          referral: "REFERRAL",
          friend: "REFERRAL",
          campaign: "CAMPAIGN",
          ad: "CAMPAIGN",
        },
      },
    ],
  },
};
