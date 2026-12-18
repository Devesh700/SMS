import { Request, Response, NextFunction } from "express";
import { enquiryService } from "./enquiry.service";

export class EnquiryController {
  async addEnquiry(req: Request, res: Response, next: NextFunction) {
    try {
      const enquiry = await enquiryService.addEnquiry(req.tenant!.schoolId, req.body, req.user?.id || "SYSTEM");
      res.status(201).json({ success: true, data: enquiry });
    } catch (err) {
      next(err);
    }
  }

  async getEnquiries(req: Request, res: Response, next: NextFunction) {
    try {
      const status = req.query.status as string | undefined;
      const enquiries = await enquiryService.listEnquiries(req.tenant!.schoolId, status);
      res.json({ success: true, data: enquiries });
    } catch (err) {
      next(err);
    }
  }

  async updateEnquiry(req: Request, res: Response, next: NextFunction) {
    try {
      const enquiry = await enquiryService.updateEnquiry(
        req.tenant!.schoolId,
        req.params.id,
        req.body,
        req.user?.id || "SYSTEM"
      );
      res.json({ success: true, data: enquiry });
    } catch (err) {
      next(err);
    }
  }

  async updateStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { status, convertedStudentId } = req.body;
      await enquiryService.updateStatus(req.tenant!.schoolId, id, status, convertedStudentId, req.user?.id || "SYSTEM");
      res.json({ success: true, message: "Enquiry status updated successfully" });
    } catch (err) {
      next(err);
    }
  }
}

export const enquiryController = new EnquiryController();
