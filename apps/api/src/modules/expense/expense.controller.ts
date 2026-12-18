import { Request, Response, NextFunction } from "express";
import { expenseService } from "./expense.service";

export class ExpenseController {
  async getExpenses(req: Request, res: Response, next: NextFunction) {
    try {
      const expenses = await expenseService.getExpenses(req.tenant!.schoolId, req.query as any);
      res.json({ success: true, data: expenses });
    } catch (err) {
      next(err);
    }
  }

  async getExpenseById(req: Request, res: Response, next: NextFunction) {
    try {
      const expense = await expenseService.getExpenseById(req.tenant!.schoolId, req.params.id);
      res.json({ success: true, data: expense });
    } catch (err) {
      next(err);
    }
  }

  async createExpense(req: Request, res: Response, next: NextFunction) {
    try {
      const expense = await expenseService.createExpense(
        req.tenant!.schoolId,
        req.body,
        req.user?.id || req.user?.email || "SYSTEM"
      );
      res.status(201).json({ success: true, data: expense });
    } catch (err) {
      next(err);
    }
  }

  async updateExpense(req: Request, res: Response, next: NextFunction) {
    try {
      const expense = await expenseService.updateExpense(
        req.tenant!.schoolId,
        req.params.id,
        req.body,
        req.user?.id || req.user?.email || "SYSTEM"
      );
      res.json({ success: true, data: expense });
    } catch (err) {
      next(err);
    }
  }

  async updateStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const approvedBy = req.user!.email;
      const expense = await expenseService.updateExpenseStatus(
        req.tenant!.schoolId,
        req.params.id,
        req.body.status,
        approvedBy
      );
      res.json({ success: true, data: expense });
    } catch (err) {
      next(err);
    }
  }
}

export const expenseController = new ExpenseController();
