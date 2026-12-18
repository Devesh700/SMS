import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import { errorHandler } from "./middleware/error-handler";
import authRoutes from "./modules/auth/auth.route";
import schoolRoutes from "./modules/school/school.route";
import configRoutes from "./modules/config/config.route";
import studentRoutes from "./modules/student/student.route";
import teacherRoutes from "./modules/teacher/teacher.route";
import attendanceRoutes from "./modules/attendance/attendance.route";
import feesRoutes from "./modules/fees/fees.route";
import expenseRoutes from "./modules/expense/expense.route";
import payrollRoutes from "./modules/payroll/payroll.route";
import coursesRoutes from "./modules/courses/courses.route";
import examinationRoutes from "./modules/examination/examination.route";
import libraryRoutes from "./modules/library/library.route";
import enquiryRoutes from "./modules/enquiry/enquiry.route";
import auditRoutes from "./modules/audit/audit.route";
import importRoutes from "./modules/import/import.route";
import dashboardRoutes from "./modules/dashboard/dashboard.route";
import { logger } from "./lib/logger";

dotenv.config();

const app = express();
const port = process.env.PORT || 4000;

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:3001,http://localhost:3000")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes("*")) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// API Routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/schools", schoolRoutes);
app.use("/api/v1/config", configRoutes);
app.use("/api/v1/dashboard", dashboardRoutes);
app.use("/api/v1/students", studentRoutes);
app.use("/api/v1/teachers", teacherRoutes);
app.use("/api/v1/attendance", attendanceRoutes);
app.use("/api/v1/fees", feesRoutes);
app.use("/api/v1/expenses", expenseRoutes);
app.use("/api/v1/payroll", payrollRoutes);
app.use("/api/v1/courses", coursesRoutes);
app.use("/api/v1/examinations", examinationRoutes);
app.use("/api/v1/library", libraryRoutes);
app.use("/api/v1/enquiries", enquiryRoutes);
app.use("/api/v1/audit", auditRoutes);
app.use("/api/v1/import", importRoutes);

// Global Error Handler
app.use(errorHandler);

if (process.env.NODE_ENV !== "test") {
  app.listen(port, () => {
    logger.info(`Server running on port ${port}`);
  });
}

export default app;
