import { authService } from "./auth.service";
import { authRepository } from "./auth.repository";

jest.mock("./auth.repository");

describe("AuthService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should throw NotFoundError if school code is not found", async () => {
    (authRepository.findSchoolByCode as jest.Mock).mockResolvedValue(null);

    await expect(authService.login("NON_EXISTENT", "admin@school.com", "password")).rejects.toThrow(
      "School with provided code not found"
    );
  });
});
