import { expenseRepository } from "./expense.repository";
import { auditService } from "../audit/audit.service";
import { CreateExpenseDTO, UpdateExpenseDTO, ExpenseStatus } from "@school-erp/shared-types";
import { NotFoundError, ValidationError } from "../../middleware/errors";

export class ExpenseService {
  async getExpenses(
    schoolId: string,
    filter?: { category?: string; status?: ExpenseStatus; startDate?: string; endDate?: string }
  ) {
    return expenseRepository.findMany(schoolId, filter);
  }

  async getExpenseById(schoolId: string, id: string) {
    const expense = await expenseRepository.findById(schoolId, id);
    if (!expense) {
      throw new NotFoundError("Expense voucher not found");
    }
    return expense;
  }

  async createExpense(schoolId: string, dto: CreateExpenseDTO, actorId: string = "SYSTEM") {
    const expense = await expenseRepository.create(schoolId, {
      category: dto.category,
      vendor: dto.vendor,
      description: dto.description,
      invoiceNumber: dto.invoiceNumber,
      paymentMode: dto.paymentMode,
      amount: dto.amount,
      incurredAt: new Date(dto.incurredAt),
    });

    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "CREATE",
      entity: "Expense",
      entityId: expense.id,
      after: { category: dto.category, amount: dto.amount, vendor: dto.vendor },
    });

    return expense;
  }

  async updateExpense(schoolId: string, id: string, dto: UpdateExpenseDTO, actorId: string = "SYSTEM") {
    const expense = await expenseRepository.findById(schoolId, id);
    if (!expense) {
      throw new NotFoundError("Expense voucher not found");
    }
    if (expense.status !== ExpenseStatus.PENDING) {
      throw new ValidationError("Only PENDING expense vouchers can be edited");
    }

    const updated = await expenseRepository.update(id, {
      ...(dto.category !== undefined ? { category: dto.category } : {}),
      ...(dto.vendor !== undefined ? { vendor: dto.vendor || null } : {}),
      ...(dto.description !== undefined ? { description: dto.description || null } : {}),
      ...(dto.invoiceNumber !== undefined ? { invoiceNumber: dto.invoiceNumber || null } : {}),
      ...(dto.paymentMode !== undefined ? { paymentMode: dto.paymentMode || null } : {}),
      ...(dto.amount !== undefined ? { amount: dto.amount } : {}),
      ...(dto.incurredAt !== undefined ? { incurredAt: new Date(dto.incurredAt) } : {}),
    });

    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "UPDATE",
      entity: "Expense",
      entityId: id,
      before: { category: expense.category, amount: Number(expense.amount), vendor: expense.vendor },
      after: dto,
    });

    return updated;
  }

  async updateExpenseStatus(schoolId: string, id: string, targetStatus: ExpenseStatus, approvedBy: string) {
    const expense = await expenseRepository.findById(schoolId, id);
    if (!expense) {
      throw new NotFoundError("Expense voucher not found");
    }

    const currentStatus = expense.status as ExpenseStatus;

    // Approval state machine validation
    if (currentStatus === ExpenseStatus.PAID) {
      throw new ValidationError("Cannot change status of an expense voucher that is already PAID");
    }

    if (currentStatus === ExpenseStatus.REJECTED && targetStatus === ExpenseStatus.PAID) {
      throw new ValidationError("Cannot mark REJECTED expense voucher as PAID");
    }

    await expenseRepository.updateStatus(schoolId, id, targetStatus, approvedBy);
    const updated = await expenseRepository.findById(schoolId, id);

    await auditService.recordAudit({
      schoolId,
      actorId: approvedBy,
      action: "UPDATE",
      entity: "Expense",
      entityId: id,
      before: { status: currentStatus },
      after: { status: targetStatus },
    });

    return updated;
  }
}

export const expenseService = new ExpenseService();

