import { examinationService } from "./examination.service";

describe("ExaminationService", () => {
  it("should calculate correct letter grade for boundary percentages", () => {
    expect(examinationService.calculateGrade(95)).toBe("A+");
    expect(examinationService.calculateGrade(90)).toBe("A+");
    expect(examinationService.calculateGrade(89.9)).toBe("A");
    expect(examinationService.calculateGrade(80)).toBe("A");
    expect(examinationService.calculateGrade(75)).toBe("B");
    expect(examinationService.calculateGrade(60)).toBe("C");
    expect(examinationService.calculateGrade(59.9)).toBe("F");
  });
});
