import { Router } from "express";
import { dashboardController } from "./dashboard.controller";
import { authGuard } from "../../middleware/auth";
import { tenantContextGuard } from "../../middleware/tenant-context";

const router = Router();

router.use(authGuard);
router.use(tenantContextGuard);

router.get("/overview", (req, res, next) => dashboardController.getOverview(req, res, next));

export default router;
