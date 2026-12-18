import { configService } from "../config/config.service";
import { configRepository } from "../config/config.repository";

jest.mock("../config/config.repository");

describe("Tenant Isolation Check", () => {
  it("should pass schoolId as first explicit parameter to repository queries", async () => {
    const schoolAId = "school-a-id";
    (configRepository.findAcademicYears as jest.Mock).mockResolvedValue([]);

    await configService.getAcademicYears(schoolAId);

    expect(configRepository.findAcademicYears).toHaveBeenCalledWith(schoolAId);
  });
});
