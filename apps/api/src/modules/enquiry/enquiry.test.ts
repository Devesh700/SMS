import { enquiryService } from "./enquiry.service";
import { enquiryRepository } from "./enquiry.repository";

jest.mock("../audit/audit.service", () => ({
  auditService: { recordAudit: jest.fn().mockResolvedValue(null) },
}));

describe("EnquiryService", () => {
  const schoolId = "school-1";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should create new enquiry with default status NEW", async () => {
    const mockEnquiry = {
      id: "enq-1",
      schoolId,
      name: "John Doe",
      phone: "1234567890",
      source: "WEBSITE",
      status: "NEW",
      followUpAt: null,
      convertedStudentId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    jest.spyOn(enquiryRepository, "createEnquiry").mockResolvedValue(mockEnquiry as any);

    const result = await enquiryService.addEnquiry(schoolId, {
      name: "John Doe",
      phone: "1234567890",
      source: "WEBSITE",
    });

    expect(result.status).toBe("NEW");
    expect(result.name).toBe("John Doe");
  });

  it("should update enquiry details", async () => {
    jest.spyOn(enquiryRepository, "findById").mockResolvedValue({
      id: "enq-1",
      schoolId,
      name: "John Doe",
      phone: "1234567890",
      status: "NEW",
    } as any);
    jest.spyOn(enquiryRepository, "updateEnquiry").mockResolvedValue({
      id: "enq-1",
      schoolId,
      name: "John Doe",
      parentName: "Richard Doe",
      gradeApplying: "Class 6",
      status: "CONTACTED",
    } as any);

    const updated = await enquiryService.updateEnquiry(schoolId, "enq-1", {
      parentName: "Richard Doe",
      gradeApplying: "Class 6",
      status: "CONTACTED",
    });

    expect(updated.parentName).toBe("Richard Doe");
    expect(updated.status).toBe("CONTACTED");
  });

  it("should update enquiry status", async () => {
    jest.spyOn(enquiryRepository, "updateEnquiryStatus").mockResolvedValue({ count: 1 } as any);

    const result = await enquiryService.updateStatus(schoolId, "enq-1", "ADMITTED", "student-123");
    expect(result.count).toBe(1);
  });
});
