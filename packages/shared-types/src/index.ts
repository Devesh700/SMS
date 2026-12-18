export enum Role {
  SUPER_ADMIN = "SUPER_ADMIN",
  SCHOOL_ADMIN = "SCHOOL_ADMIN",
  PRINCIPAL = "PRINCIPAL",
  TEACHER = "TEACHER",
  ACCOUNTANT = "ACCOUNTANT",
  FRONT_DESK = "FRONT_DESK",
  STUDENT = "STUDENT",
  PARENT = "PARENT",
  AUDITOR = "AUDITOR",
}

export enum StudentStatus {
  ACTIVE = "ACTIVE",
  ALUMNI = "ALUMNI",
  TRANSFERRED = "TRANSFERRED",
  DROPPED = "DROPPED",
}

export enum AttendanceStatus {
  PRESENT = "PRESENT",
  ABSENT = "ABSENT",
  LATE = "LATE",
  HALF_DAY = "HALF_DAY",
  LEAVE = "LEAVE",
}

export enum FeeMode {
  CASH = "CASH",
  CHEQUE = "CHEQUE",
  ONLINE = "ONLINE",
}

export enum FeeStatus {
  PAID = "PAID",
  PARTIAL = "PARTIAL",
  PENDING = "PENDING",
  REFUNDED = "REFUNDED",
}

export enum ExpenseStatus {
  PENDING = "PENDING",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
  PAID = "PAID",
}

export enum PayrollStatus {
  DRAFT = "DRAFT",
  PROCESSED = "PROCESSED",
  PAID = "PAID",
}

export enum EnquiryStatus {
  NEW = "NEW",
  CONTACTED = "CONTACTED",
  VISITED = "VISITED",
  ADMITTED = "ADMITTED",
  LOST = "LOST",
}

export enum ImportJobStatus {
  UPLOADED = "UPLOADED",
  MAPPING = "MAPPING",
  VALIDATING = "VALIDATING",
  IMPORTING = "IMPORTING",
  COMPLETED = "COMPLETED",
  FAILED = "FAILED",
  ROLLED_BACK = "ROLLED_BACK",
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  meta?: PaginationMeta;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface SchoolDTO {
  id: string;
  name: string;
  code: string;
  timezone: string;
  academicYearStart: number;
  gstin?: string | null;
  gstRegistered?: boolean;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  board?: string | null;
  affiliationNo?: string | null;
  udiseCode?: string | null;
  principalName?: string | null;
  createdAt: Date | string;
}

export interface UserDTO {
  id: string;
  schoolId: string;
  email: string;
  role: Role;
  isActive: boolean;
  createdAt: Date | string;
  school?: SchoolDTO;
}

export interface AcademicYearDTO {
  id: string;
  schoolId: string;
  label: string;
  startDate: Date | string;
  endDate: Date | string;
  isCurrent: boolean;
}

export interface ClassSectionDTO {
  id: string;
  schoolId: string;
  className: string;
  section: string;
  academicYearId: string;
  classTeacherId?: string | null;
  classTeacher?: TeacherDTO | null;
  academicYear?: AcademicYearDTO;
}

export interface SubjectDTO {
  id: string;
  schoolId: string;
  name: string;
  code?: string | null;
  type?: string | null;
  description?: string | null;
}

export interface StudentDTO {
  id: string;
  schoolId: string;
  admissionNo: string;
  firstName: string;
  middleName?: string | null;
  lastName: string;
  dob?: Date | string | null;
  gender?: string | null;
  bloodGroup?: string | null;
  nationality?: string | null;
  religion?: string | null;
  category?: string | null;
  aadhaarNumber?: string | null;
  rollNumber?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  classId?: string | null;
  sectionId?: string | null;
  classSectionId?: string | null;
  joiningAcademicYearId?: string | null;
  joiningClassSectionId?: string | null;
  guardianName?: string | null;
  guardianPhone?: string | null;
  guardianRelation?: string | null;
  guardianEmail?: string | null;
  fatherName?: string | null;
  fatherPhone?: string | null;
  fatherOccupation?: string | null;
  motherName?: string | null;
  motherPhone?: string | null;
  motherOccupation?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  emergencyContactRelation?: string | null;
  medicalConditions?: string | null;
  allergies?: string | null;
  enrollmentToken?: string | null;
  status: StudentStatus;
  customFields?: Record<string, any> | null;
  createdAt: Date | string;
  classSection?: ClassSectionDTO | null;
}

export interface CreateStudentDTO {
  firstName: string;
  middleName?: string;
  lastName: string;
  admissionNo?: string;
  dob?: string;
  gender?: string;
  bloodGroup?: string;
  nationality?: string;
  religion?: string;
  category?: string;
  aadhaarNumber?: string;
  rollNumber?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  classId?: string;
  sectionId?: string;
  classSectionId?: string;
  joiningAcademicYearId?: string;
  joiningClassSectionId?: string;
  guardianName?: string;
  guardianPhone?: string;
  guardianRelation?: string;
  guardianEmail?: string;
  fatherName?: string;
  fatherPhone?: string;
  fatherOccupation?: string;
  motherName?: string;
  motherPhone?: string;
  motherOccupation?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelation?: string;
  medicalConditions?: string;
  allergies?: string;
  customFields?: Record<string, any>;
}

export interface UpdateStudentDTO {
  firstName?: string;
  middleName?: string;
  lastName?: string;
  dob?: string;
  gender?: string;
  bloodGroup?: string;
  nationality?: string;
  religion?: string;
  category?: string;
  aadhaarNumber?: string;
  rollNumber?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  classId?: string;
  sectionId?: string;
  classSectionId?: string;
  guardianName?: string;
  guardianPhone?: string;
  guardianRelation?: string;
  guardianEmail?: string;
  fatherName?: string;
  fatherPhone?: string;
  fatherOccupation?: string;
  motherName?: string;
  motherPhone?: string;
  motherOccupation?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelation?: string;
  medicalConditions?: string;
  allergies?: string;
  status?: StudentStatus;
  customFields?: Record<string, any>;
}

export interface StudentFilterDTO {
  search?: string;
  classId?: string;
  sectionId?: string;
  classSectionId?: string;
  status?: StudentStatus;
  page?: number;
  limit?: number;
}

export interface TeacherDTO {
  id: string;
  schoolId: string;
  userId?: string | null;
  employeeId?: string | null;
  firstName: string;
  middleName?: string | null;
  lastName: string;
  phone?: string | null;
  email?: string | null;
  dob?: Date | string | null;
  gender?: string | null;
  bloodGroup?: string | null;
  department?: string | null;
  designation?: string | null;
  employmentType?: string | null;
  status?: string | null;
  qualification?: string | null;
  experienceYears?: number | null;
  joinDate?: Date | string | null;
  panNumber?: string | null;
  aadhaarNumber?: string | null;
  bankName?: string | null;
  bankAccountNo?: string | null;
  ifscCode?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  emergencyContactRelation?: string | null;
  customFields?: Record<string, any> | null;
  createdAt: Date | string;
  user?: UserDTO | null;
  representedClasses?: ClassSectionDTO[];
}

export interface CreateTeacherDTO {
  employeeId?: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  phone?: string;
  email?: string;
  dob?: string;
  gender?: string;
  bloodGroup?: string;
  department?: string;
  designation?: string;
  employmentType?: string;
  status?: string;
  qualification?: string;
  experienceYears?: number;
  joinDate?: string;
  panNumber?: string;
  aadhaarNumber?: string;
  bankName?: string;
  bankAccountNo?: string;
  ifscCode?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelation?: string;
  createAccount?: boolean;
  customFields?: Record<string, any>;
}

export interface UpdateTeacherDTO {
  firstName?: string;
  middleName?: string;
  lastName?: string;
  phone?: string;
  email?: string;
  dob?: string;
  gender?: string;
  bloodGroup?: string;
  department?: string;
  designation?: string;
  employmentType?: string;
  status?: string;
  qualification?: string;
  experienceYears?: number;
  joinDate?: string;
  panNumber?: string;
  aadhaarNumber?: string;
  bankName?: string;
  bankAccountNo?: string;
  ifscCode?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelation?: string;
  customFields?: Record<string, any>;
}

export interface TeacherFilterDTO {
  search?: string;
  page?: number;
  limit?: number;
}

export interface AttendanceDTO {
  id: string;
  schoolId: string;
  studentId?: string | null;
  teacherId?: string | null;
  date: Date | string;
  status: AttendanceStatus;
  markedBy: string;
  createdAt: Date | string;
  student?: StudentDTO | null;
  teacher?: TeacherDTO | null;
}

export interface MarkStudentAttendanceDTO {
  studentId: string;
  status: AttendanceStatus;
}

export interface BulkAttendanceDTO {
  date: string;
  classId?: string;
  sectionId?: string;
  records: MarkStudentAttendanceDTO[];
}

export interface AttendanceSummaryDTO {
  total: number;
  present: number;
  absent: number;
  late: number;
  halfDay: number;
  leave: number;
  attendancePercentage: number;
}

export interface AttendanceFilterDTO {
  date?: string;
  classId?: string;
  sectionId?: string;
  studentId?: string;
  teacherId?: string;
  startDate?: string;
  endDate?: string;
}

export interface FeeHeadDTO {
  id: string;
  schoolId: string;
  name: string;
  code: string;
  category: string;
  frequency: string;
  isRefundable: boolean;
  taxable: boolean;
  gstRate?: number | string | null;
  ledgerAccountCode?: string | null;
  dueDateRule?: string | null;
  lateFinePerDay?: number | string | null;
  description?: string | null;
  isActive: boolean;
  createdAt: Date | string;
}

export interface CreateFeeHeadDTO {
  name: string;
  code: string;
  category?: string;
  frequency?: string;
  isRefundable?: boolean;
  taxable?: boolean;
  gstRate?: number;
  ledgerAccountCode?: string;
  dueDateRule?: string;
  lateFinePerDay?: number;
  description?: string;
  isActive?: boolean;
}

export interface FeeStructureDTO {
  id: string;
  schoolId: string;
  classId?: string | null;
  classSectionId?: string | null;
  feeHead: string;
  amount: number | string;
  academicYearId: string;
  createdAt: Date | string;
  academicYear?: AcademicYearDTO;
  items?: FeeStructureItemDTO[];
}

export interface CreateFeeStructureDTO {
  feeHead: string;
  amount: number;
  classId?: string;
  classSectionId?: string;
  academicYearId: string;
  items?: CreateFeeStructureItemDTO[];
}

export interface FeeTransactionDTO {
  id: string;
  schoolId: string;
  studentId: string;
  amount: number | string;
  mode: FeeMode | string;
  receiptNo: string;
  paidAt: Date | string;
  status: FeeStatus | string;
  student?: StudentDTO;
}

export interface CollectFeeDTO {
  studentId: string;
  amount: number;
  mode: FeeMode;
  feeHead?: string;
  idempotencyKey?: string;
}

export interface FeeDuesSummaryDTO {
  totalStructureAmount: number;
  totalPaidAmount: number;
  balanceDue: number;
  status: FeeStatus;
  transactions: FeeTransactionDTO[];
}

export interface ExpenseDTO {
  id: string;
  schoolId: string;
  category: string;
  vendor?: string | null;
  description?: string | null;
  invoiceNumber?: string | null;
  paymentMode?: string | null;
  amount: number | string;
  approvedBy?: string | null;
  status: ExpenseStatus | string;
  incurredAt: Date | string;
  createdAt: Date | string;
}

export interface CreateExpenseDTO {
  category: string;
  vendor?: string;
  description?: string;
  invoiceNumber?: string;
  paymentMode?: string;
  amount: number;
  incurredAt: string;
}

export interface UpdateExpenseDTO {
  category?: string;
  vendor?: string;
  description?: string;
  invoiceNumber?: string;
  paymentMode?: string;
  amount?: number;
  incurredAt?: string;
}

export interface UpdateExpenseStatusDTO {
  status: ExpenseStatus;
}

export interface PayrollDTO {
  id: string;
  schoolId: string;
  teacherId: string;
  month: number;
  year: number;
  voucherNumber?: string | null;
  totalWorkingDays?: number;
  presentDays?: number | string;
  paidLeaveDays?: number | string;
  unpaidAbsentDays?: number | string;
  basic: number | string;
  allowances: Record<string, number>;
  grossPay?: number | string;
  deductions: Record<string, number>;
  unpaidLeaveDeduction?: number | string;
  taxDeduction?: number | string;
  pfDeduction?: number | string;
  netPay: number | string;
  status: PayrollStatus | string;
  gstInvoiceNumber?: string | null;
  gstAmount?: number | string | null;
  invoiceDate?: Date | string | null;
  createdAt: Date | string;
  teacher?: TeacherDTO;
}

export interface CreatePayrollDTO {
  teacherId: string;
  month: number;
  year: number;
  basic: number;
  allowances?: Record<string, number>;
  deductions?: Record<string, number>;
}

export interface RunPayrollDTO {
  month: number;
  year: number;
}

export interface ClassSubjectMappingDTO {
  id: string;
  schoolId: string;
  academicYearId: string;
  classId: string;
  subjectId: string;
  teacherId?: string | null;
  academicYear?: AcademicYearDTO;
  classSection?: ClassSectionDTO;
  subject?: SubjectDTO;
  teacher?: TeacherDTO | null;
}

export interface AssignTeacherSubjectDTO {
  academicYearId?: string;
  classId: string;
  subjectId: string;
  teacherId?: string | null;
}

export interface ExamDTO {
  id: string;
  schoolId: string;
  name: string;
  academicYearId: string;
  term?: string | null;
  examType?: string;
  weightage?: number | string | null;
  createdAt: Date | string;
  academicYear?: AcademicYearDTO;
}

export interface CreateExamDTO {
  name: string;
  academicYearId: string;
  term?: string;
  examType?: string;
  weightage?: number;
}

export interface ExamResultDTO {
  id: string;
  schoolId: string;
  examId: string;
  studentId: string;
  subjectId: string;
  marksObtained: number | string;
  maxMarks: number | string;
  grade?: string | null;
  student?: StudentDTO;
  subject?: SubjectDTO;
}

export interface EnterMarksDTO {
  examId: string;
  studentId: string;
  subjectId: string;
  marksObtained: number;
  maxMarks: number;
}

export interface StudentReportCardDTO {
  student: StudentDTO;
  exam: ExamDTO;
  results: ExamResultDTO[];
  totalMarksObtained: number;
  totalMaxMarks: number;
  percentage: number;
  overallGrade: string;
}

// RBAC Permissions Mapping
export type Permission =
  | "school:manage"
  | "config:read"
  | "config:write"
  | "student:read"
  | "student:write"
  | "teacher:read"
  | "teacher:write"
  | "attendance:read"
  | "attendance:write"
  | "fee:read"
  | "fee:write"
  | "expense:read"
  | "expense:write"
  | "expense:approve"
  | "payroll:read"
  | "payroll:write"
  | "exam:read"
  | "exam:write"
  | "book:read"
  | "book:write"
  | "enquiry:read"
  | "enquiry:write"
  | "import:manage"
  | "audit:read";

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  [Role.SUPER_ADMIN]: [
    "school:manage",
    "config:read",
    "config:write",
    "student:read",
    "student:write",
    "teacher:read",
    "teacher:write",
    "attendance:read",
    "attendance:write",
    "fee:read",
    "fee:write",
    "expense:read",
    "expense:write",
    "expense:approve",
    "payroll:read",
    "payroll:write",
    "exam:read",
    "exam:write",
    "book:read",
    "book:write",
    "enquiry:read",
    "enquiry:write",
    "import:manage",
    "audit:read",
  ],
  [Role.SCHOOL_ADMIN]: [
    "config:read",
    "config:write",
    "student:read",
    "student:write",
    "teacher:read",
    "teacher:write",
    "attendance:read",
    "attendance:write",
    "fee:read",
    "fee:write",
    "expense:read",
    "expense:write",
    "expense:approve",
    "payroll:read",
    "payroll:write",
    "exam:read",
    "exam:write",
    "book:read",
    "book:write",
    "enquiry:read",
    "enquiry:write",
    "import:manage",
    "audit:read",
  ],
  [Role.PRINCIPAL]: [
    "config:read",
    "student:read",
    "teacher:read",
    "attendance:read",
    "fee:read",
    "expense:read",
    "expense:approve",
    "payroll:read",
    "exam:read",
    "exam:write",
    "book:read",
    "enquiry:read",
    "audit:read",
  ],
  [Role.TEACHER]: [
    "config:read",
    "student:read",
    "attendance:read",
    "attendance:write",
    "exam:read",
    "exam:write",
    "book:read",
  ],
  [Role.ACCOUNTANT]: [
    "fee:read",
    "fee:write",
    "expense:read",
    "expense:write",
    "payroll:read",
    "payroll:write",
    "student:read",
  ],
  [Role.FRONT_DESK]: [
    "enquiry:read",
    "enquiry:write",
    "student:read",
  ],
  [Role.STUDENT]: [
    "student:read",
    "attendance:read",
    "fee:read",
    "exam:read",
    "book:read",
  ],
  [Role.PARENT]: [
    "student:read",
    "attendance:read",
    "fee:read",
    "exam:read",
  ],
  [Role.AUDITOR]: [
    "audit:read",
    "fee:read",
    "expense:read",
    "payroll:read",
    "student:read",
    "exam:read",
  ],
};

// Library DTOs
export interface BookDTO {
  id: string;
  schoolId: string;
  title: string;
  author?: string | null;
  isbn?: string | null;
  category?: string | null;
  publisher?: string | null;
  shelfLocation?: string | null;
  totalCopies: number;
  availableCopies: number;
  createdAt: Date | string;
}

export interface CreateBookDTO {
  title: string;
  author?: string;
  isbn?: string;
  category?: string;
  publisher?: string;
  shelfLocation?: string;
  totalCopies: number;
}

export interface UpdateBookDTO {
  title?: string;
  author?: string;
  isbn?: string;
  category?: string;
  publisher?: string;
  shelfLocation?: string;
  totalCopies?: number;
}

export type LoanStatus = "ISSUED" | "RETURNED" | "OVERDUE";

export interface BookLoanDTO {
  id: string;
  schoolId: string;
  bookId: string;
  studentId: string;
  issuedAt: Date | string;
  dueAt?: Date | string;
  dueDate: Date | string;
  returnedAt?: Date | string | null;
  status: LoanStatus;
  book?: BookDTO;
  student?: StudentDTO;
}

export interface IssueBookLoanDTO {
  bookId: string;
  studentId: string;
  dueDate: string;
}

// Enquiry DTOs
export interface EnquiryDTO {
  id: string;
  schoolId: string;
  name?: string;
  applicantName?: string;
  parentName?: string | null;
  phone: string;
  email?: string | null;
  gradeApplying?: string | null;
  source?: string | null;
  status: EnquiryStatus;
  notes?: string | null;
  followUpAt?: Date | string | null;
  convertedStudentId?: string | null;
  createdAt: Date | string;
}

export interface CreateEnquiryDTO {
  name?: string;
  applicantName?: string;
  parentName?: string;
  phone: string;
  email?: string;
  gradeApplying?: string;
  source?: string;
  notes?: string;
  followUpAt?: string;
}

export interface UpdateEnquiryDTO {
  name?: string;
  parentName?: string;
  phone?: string;
  email?: string;
  gradeApplying?: string;
  source?: string;
  status?: EnquiryStatus;
  notes?: string;
  followUpAt?: string;
  convertedStudentId?: string;
}

// Audit Log DTOs
export type AuditAction = "CREATE" | "UPDATE" | "DELETE";

export interface AuditLogDTO {
  id: string;
  schoolId: string;
  actorId: string;
  action: AuditAction;
  entity: string;
  entityId: string;
  before?: Record<string, any> | null;
  after?: Record<string, any> | null;
  details?: Record<string, any> | null;
  createdAt: Date | string;
}

export interface QueryAuditLogDTO {
  entity?: string;
  actorId?: string;
  action?: AuditAction;
  page?: number;
  limit?: number;
}

// Import Job DTOs
export interface ImportJobDTO {
  id: string;
  schoolId: string;
  module: string;
  fileUrl: string;
  status: ImportJobStatus;
  mapping?: Record<string, string> | null;
  totalRows?: number | null;
  successRows?: number | null;
  failedRows?: number | null;
  errorReportUrl?: string | null;
  createdBy: string;
  createdAt: Date | string;
}

export interface CreateImportJobDTO {
  module: string;
  rawCsv: string;
}

export interface MapColumnsDTO {
  jobId: string;
  mapping: Record<string, string>;
}

export interface DryRunValidationDTO {
  validCount: number;
  errorCount: number;
  errors: Array<{ row: number; column: string; message: string }>;
}

export enum FeeLedgerType {
  CHARGE = "CHARGE",
  PAYMENT = "PAYMENT",
  DISCOUNT = "DISCOUNT",
  WAIVER = "WAIVER",
}

export interface StudentFeeLedgerDTO {
  id: string;
  schoolId: string;
  studentId: string;
  academicYearId: string;
  term?: string | null;
  feeHead: string;
  amount: number | string;
  type: FeeLedgerType;
  entryDate: Date | string;
  receiptNo?: string | null;
  notes?: string | null;
  createdAt: Date | string;
  academicYear?: AcademicYearDTO;
}

export interface CreateFeeLedgerEntryDTO {
  academicYearId: string;
  term?: string;
  feeHead: string;
  amount: number;
  type: FeeLedgerType;
  receiptNo?: string;
  notes?: string;
}

export interface StudentEnrollmentHistoryDTO {
  id: string;
  schoolId: string;
  studentId: string;
  academicYearId: string;
  className: string;
  section: string;
  status: StudentStatus;
  promotedAt?: Date | string | null;
  createdAt: Date | string;
  academicYear?: AcademicYearDTO;
}

export interface TeacherQualificationHistoryDTO {
  id: string;
  schoolId: string;
  teacherId: string;
  degree: string;
  institution?: string | null;
  yearObtained?: number | null;
  addedOn: Date | string;
  createdAt: Date | string;
}

export interface CreateTeacherQualificationDTO {
  degree: string;
  institution?: string;
  yearObtained?: number;
}

export interface TeacherSalaryHistoryDTO {
  id: string;
  schoolId: string;
  teacherId: string;
  effectiveFrom: Date | string;
  basic: number | string;
  allowances: Record<string, number>;
  deductions: Record<string, number>;
  netSalary: number | string;
  notes?: string | null;
  createdAt: Date | string;
}

export interface CreateTeacherSalaryRevisionDTO {
  effectiveFrom: string;
  basic: number;
  allowances?: Record<string, number>;
  deductions?: Record<string, number>;
  notes?: string;
}

export interface TeacherAssignmentHistoryDTO {
  id: string;
  schoolId: string;
  teacherId: string;
  academicYearId: string;
  className: string;
  section: string;
  subjectName: string;
  createdAt: Date | string;
  academicYear?: AcademicYearDTO;
}

export interface StudentFullHistoryDTO {
  student: StudentDTO;
  enrollmentHistory: StudentEnrollmentHistoryDTO[];
  feeLedgers: StudentFeeLedgerDTO[];
  examHistory: ExamResultDTO[];
  derivedBalance: number;
}

export interface TeacherFullHistoryDTO {
  teacher: TeacherDTO;
  qualifications: TeacherQualificationHistoryDTO[];
  salaryHistory: TeacherSalaryHistoryDTO[];
  assignments: TeacherAssignmentHistoryDTO[];
}

export interface FeeStructureItemDTO {
  id: string;
  schoolId: string;
  feeStructureId: string;
  feeHead: string;
  amount: number | string;
  term?: string | null;
  dueDate?: Date | string | null;
  taxable: boolean;
  gstRate?: number | string | null;
  createdAt: Date | string;
}

export interface CreateFeeStructureItemDTO {
  feeHead: string;
  amount: number;
  term?: string;
  dueDate?: string;
  taxable?: boolean;
  gstRate?: number;
}

export interface StudentFeeDiscountDTO {
  id: string;
  schoolId: string;
  studentId: string;
  academicYearId: string;
  feeHead: string;
  discountType: "PERCENTAGE" | "FLAT" | string;
  value: number | string;
  reason?: string | null;
  approvedBy?: string | null;
  effectiveFrom: Date | string;
  createdAt: Date | string;
}

export interface CreateStudentFeeDiscountDTO {
  studentId: string;
  academicYearId: string;
  feeHead: string;
  discountType: "PERCENTAGE" | "FLAT";
  value: number;
  reason?: string;
  approvedBy?: string;
}

export interface StudentFeeSummaryDTO {
  id: string;
  schoolId: string;
  studentId: string;
  academicYearId: string;
  totalCharged: number | string;
  totalPaid: number | string;
  totalDiscount: number | string;
  balanceDue: number | string;
  lastRefreshedAt: Date | string;
}

export interface StudentAcademicSummaryDTO {
  id: string;
  schoolId: string;
  studentId: string;
  academicYearId: string;
  examId?: string | null;
  term?: string | null;
  totalMarksObtained: number | string;
  totalMaxMarks: number | string;
  percentage: number | string;
  rank?: number | null;
  grade?: string | null;
  updatedAt: Date | string;
}

export interface ReportCardDTO {
  id: string;
  schoolId: string;
  studentId: string;
  academicYearId: string;
  term: string;
  classSectionId: string;
  subjectResults: any;
  totalMarks: number | string;
  percentage: number | string;
  overallGrade?: string | null;
  rank?: number | null;
  remarks?: string | null;
  generatedAt: Date | string;
  generatedBy: string;
  pdfUrl?: string | null;
}

export interface GenerateReportCardDTO {
  studentId: string;
  academicYearId: string;
  term: string;
  remarks?: string;
}

export interface ReceiptLineItemDTO {
  feeHead: string;
  amount: number;
  taxable: boolean;
  gstRate: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
}

export interface ReceiptDTO {
  id: string;
  schoolId: string;
  invoiceNumber: string;
  studentId: string;
  academicYearId?: string | null;
  issuedAt: Date | string;
  lineItems: ReceiptLineItemDTO[] | any;
  subtotal: number | string;
  totalTax: number | string;
  grandTotal: number | string;
  mode: string;
  status: string;
  cancelledReason?: string | null;
  feeLedgerIds?: any;
  createdAt: Date | string;
}

export interface CreateReceiptDTO {
  studentId: string;
  academicYearId?: string;
  mode: FeeMode | string;
  lineItems: Array<{ feeHead: string; amount: number; taxable?: boolean; gstRate?: number }>;
}

export interface DashboardOverviewDTO {
  totalStudents: number;
  newStudentsThisMonth: number;
  activeTeachers: number;
  todayAttendance: {
    totalMarked: number;
    presentCount: number;
    absentCount: number;
    percentage: number;
    isMarkedToday: boolean;
  };
  monthFeeCollected: number;
  monthExpenses: number;
  pendingEnquiries: number;
  activeBookIssues: number;
}



