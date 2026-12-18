import { Router } from "express";
import { enquiryController } from "./enquiry.controller";
import { validate } from "../../middleware/validate";
import { createEnquirySchema, updateEnquirySchema, updateEnquiryStatusSchema } from "./enquiry.schema";
import { authGuard } from "../../middleware/auth";
import { tenantContextGuard } from "../../middleware/tenant-context";
import { rbac } from "../../middleware/rbac";

const router = Router();

router.use(authGuard, tenantContextGuard);

router.get("/", rbac("enquiry:read"), (req, res, next) =>
  enquiryController.getEnquiries(req, res, next)
);

router.post("/", rbac("enquiry:write"), validate(createEnquirySchema), (req, res, next) =>
  enquiryController.addEnquiry(req, res, next)
);

router.put("/:id", rbac("enquiry:write"), validate(updateEnquirySchema), (req, res, next) =>
  enquiryController.updateEnquiry(req, res, next)
);

router.patch("/:id/status", rbac("enquiry:write"), validate(updateEnquiryStatusSchema), (req, res, next) =>
  enquiryController.updateStatus(req, res, next)
);

export default router;
