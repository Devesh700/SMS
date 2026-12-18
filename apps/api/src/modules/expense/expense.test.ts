import { expenseService } from "./expense.service";
import { expenseRepository } from "./expense.repository";
import { ExpenseStatus } from "@school-erp/shared-types";

jest.mock("./expense.repository");

describe("ExpenseService", () => {
  const schoolA = "school-a-id";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should reject status update if expense voucher is already PAID", async () => {
    (expenseRepository.findById as jest.Mock).mockResolvedValue({
      id: "exp-1",
      schoolId: schoolA,
      status: ExpenseStatus.PAID,
    });

    await expect(
      expenseService.updateExpenseStatus(schoolA, "exp-1", ExpenseStatus.PENDING, "admin@school.com")
    ).rejects.toThrow("Cannot change status of an expense voucher that is already PAID");
  });
});
