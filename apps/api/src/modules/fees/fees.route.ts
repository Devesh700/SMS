import { Router } from "express";
import { feesController } from "./fees.controller";
import { validate } from "../../middleware/validate";
import {
  createFeeStructureSchema,
  updateFeeStructureSchema,
  collectFeeSchema,
  queryFeesSchema,
  createFeeHeadSchema,
  updateFeeHeadSchema,
  createDiscountSchema,
  cancelReceiptSchema,
} from "./fees.schema";
import { authGuard } from "../../middleware/auth";
import { tenantContextGuard } from "../../middleware/tenant-context";
import { rbac } from "../../middleware/rbac";

const router = Router();

router.use(authGuard, tenantContextGuard);

router.get("/heads", rbac("fee:read"), (req, res, next) =>
  feesController.getHeads(req, res, next)
);

router.post("/heads", rbac("fee:write"), validate(createFeeHeadSchema), (req, res, next) =>
  feesController.createHead(req, res, next)
);

router.put("/heads/:id", rbac("fee:write"), validate(updateFeeHeadSchema), (req, res, next) =>
  feesController.updateHead(req, res, next)
);

router.delete("/heads/:id", rbac("fee:write"), (req, res, next) =>
  feesController.deleteHead(req, res, next)
);

router.get("/structures", rbac("fee:read"), validate(queryFeesSchema), (req, res, next) =>
  feesController.getStructures(req, res, next)
);

router.post("/structures", rbac("fee:write"), validate(createFeeStructureSchema), (req, res, next) =>
  feesController.createStructure(req, res, next)
);

router.put("/structures/:id", rbac("fee:write"), validate(updateFeeStructureSchema), (req, res, next) =>
  feesController.updateStructure(req, res, next)
);

router.delete("/structures/:id", rbac("fee:write"), (req, res, next) =>
  feesController.deleteStructure(req, res, next)
);

router.get("/dues/:studentId", rbac("fee:read"), (req, res, next) =>
  feesController.getDues(req, res, next)
);

router.get("/receipts/:studentId", rbac("fee:read"), (req, res, next) =>
  feesController.getReceipts(req, res, next)
);

router.patch("/receipts/:id/cancel", rbac("fee:write"), validate(cancelReceiptSchema), (req, res, next) =>
  feesController.cancelReceipt(req, res, next)
);

router.get("/discounts/:studentId", rbac("fee:read"), (req, res, next) =>
  feesController.getDiscounts(req, res, next)
);

router.post("/discounts", rbac("fee:write"), validate(createDiscountSchema), (req, res, next) =>
  feesController.createDiscount(req, res, next)
);

router.post("/collect", rbac("fee:write"), validate(collectFeeSchema), (req, res, next) =>
  feesController.collectFee(req, res, next)
);

export default router;
