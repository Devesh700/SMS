import { Request, Response, NextFunction } from "express";
import { feesService } from "./fees.service";

export class FeesController {
  async getHeads(req: Request, res: Response, next: NextFunction) {
    try {
      const heads = await feesService.getFeeHeads(req.tenant!.schoolId);
      res.json({ success: true, data: heads });
    } catch (err) {
      next(err);
    }
  }

  async createHead(req: Request, res: Response, next: NextFunction) {
    try {
      const head = await feesService.createFeeHead(req.tenant!.schoolId, req.body, req.user?.id || "SYSTEM");
      res.status(201).json({ success: true, data: head });
    } catch (err) {
      next(err);
    }
  }

  async updateHead(req: Request, res: Response, next: NextFunction) {
    try {
      const head = await feesService.updateFeeHead(
        req.tenant!.schoolId,
        req.params.id,
        req.body,
        req.user?.id || "SYSTEM"
      );
      res.json({ success: true, data: head });
    } catch (err) {
      next(err);
    }
  }

  async deleteHead(req: Request, res: Response, next: NextFunction) {
    try {
      await feesService.deleteFeeHead(req.tenant!.schoolId, req.params.id, req.user?.id || "SYSTEM");
      res.json({ success: true, message: "Fee head deleted successfully" });
    } catch (err) {
      next(err);
    }
  }

  async getStructures(req: Request, res: Response, next: NextFunction) {
    try {
      const { academicYearId, classId, classSectionId } = req.query as { academicYearId?: string; classId?: string; classSectionId?: string };
      const structures = await feesService.getFeeStructures(req.tenant!.schoolId, academicYearId, classId, classSectionId);
      res.json({ success: true, data: structures });
    } catch (err) {
      next(err);
    }
  }

  async createStructure(req: Request, res: Response, next: NextFunction) {
    try {
      const structure = await feesService.createFeeStructure(req.tenant!.schoolId, req.body, req.user?.id || "SYSTEM");
      res.status(201).json({ success: true, data: structure });
    } catch (err) {
      next(err);
    }
  }

  async updateStructure(req: Request, res: Response, next: NextFunction) {
    try {
      const structure = await feesService.updateFeeStructure(
        req.tenant!.schoolId,
        req.params.id,
        req.body,
        req.user?.id || "SYSTEM"
      );
      res.json({ success: true, data: structure });
    } catch (err) {
      next(err);
    }
  }

  async deleteStructure(req: Request, res: Response, next: NextFunction) {
    try {
      await feesService.deleteFeeStructure(req.tenant!.schoolId, req.params.id, req.user?.id || "SYSTEM");
      res.json({ success: true, message: "Fee structure deleted successfully" });
    } catch (err) {
      next(err);
    }
  }

  async getDues(req: Request, res: Response, next: NextFunction) {
    try {
      const studentId = req.params.studentId;
      const summary = await feesService.getStudentDuesSummary(req.tenant!.schoolId, studentId);
      res.json({ success: true, data: summary });
    } catch (err) {
      next(err);
    }
  }

  async getReceipts(req: Request, res: Response, next: NextFunction) {
    try {
      const receipts = await feesService.getStudentReceipts(req.tenant!.schoolId, req.params.studentId);
      res.json({ success: true, data: receipts });
    } catch (err) {
      next(err);
    }
  }

  async cancelReceipt(req: Request, res: Response, next: NextFunction) {
    try {
      const receipt = await feesService.cancelReceipt(
        req.tenant!.schoolId,
        req.params.id,
        req.body.cancelledReason,
        req.user?.id || "SYSTEM"
      );
      res.json({ success: true, data: receipt });
    } catch (err) {
      next(err);
    }
  }

  async getDiscounts(req: Request, res: Response, next: NextFunction) {
    try {
      const discounts = await feesService.getStudentDiscounts(req.tenant!.schoolId, req.params.studentId);
      res.json({ success: true, data: discounts });
    } catch (err) {
      next(err);
    }
  }

  async createDiscount(req: Request, res: Response, next: NextFunction) {
    try {
      const discount = await feesService.createStudentDiscount(
        req.tenant!.schoolId,
        { ...req.body, approvedBy: req.user?.id || "SYSTEM" },
        req.user?.id || "SYSTEM"
      );
      res.status(201).json({ success: true, data: discount });
    } catch (err) {
      next(err);
    }
  }

  async collectFee(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await feesService.collectFee(req.tenant!.schoolId, req.body, req.user?.id || "SYSTEM");
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
}

export const feesController = new FeesController();
