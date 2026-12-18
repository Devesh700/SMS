"use client";

import React, { useState } from "react";
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Button,
  Paper,
  Chip,
  IconButton,
  Tooltip,
  Skeleton,
} from "@mui/material";
import {
  People as StudentsIcon,
  School as TeachersIcon,
  EventAvailable as AttendanceIcon,
  Payments as FeesIcon,
  FileUpload as ImportIcon,
  ReceiptLong as ExpenseIcon,
  LocalLibrary as LibraryIcon,
  Assignment as ExamIcon,
  ContactPhone as EnquiryIcon,
  AccountBalanceWallet as PayrollIcon,
  Bolt as QuickActionIcon,
  Search as SearchIcon,
  ArrowForward as ArrowIcon,
} from "@mui/icons-material";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { OnboardingChecklist } from "@/components/ui/OnboardingChecklist";
import { QuickFeeModal } from "@/components/ui/QuickFeeModal";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { DashboardOverviewDTO } from "@school-erp/shared-types";

function DashboardContent() {
  const router = useRouter();
  const [quickFeeOpen, setQuickFeeOpen] = useState(false);

  const { data: overviewRes, isLoading } = useQuery({
    queryKey: ["dashboard-overview"],
    queryFn: () => apiClient<DashboardOverviewDTO>("/dashboard/overview"),
  });

  const overview = overviewRes?.data;

  const stats = [
    {
      title: "Total Students",
      value: overview ? (overview.totalStudents ?? 0).toLocaleString() : "0",
      icon: <StudentsIcon color="primary" fontSize="large" />,
      change: `+${overview?.newStudentsThisMonth ?? 0} enrolled this month`,
    },
    {
      title: "Active Faculty",
      value: overview ? (overview.activeTeachers ?? 0).toLocaleString() : "0",
      icon: <TeachersIcon color="secondary" fontSize="large" />,
      change: "Certified teaching staff",
    },
    {
      title: "Today's Attendance",
      value: overview?.todayAttendance?.isMarkedToday ? `${overview.todayAttendance.percentage}%` : "Pending",
      icon: <AttendanceIcon color="success" fontSize="large" />,
      change: overview?.todayAttendance?.isMarkedToday
        ? `${overview.todayAttendance.presentCount} marked present`
        : "Awaiting morning roll call",
    },
    {
      title: "Fee Collection (Month)",
      value: overview ? `₹${(overview.monthFeeCollected ?? 0).toLocaleString()}` : "₹0",
      icon: <FeesIcon color="warning" fontSize="large" />,
      change: overview?.monthExpenses
        ? `Expenses: ₹${overview.monthExpenses.toLocaleString()}`
        : "Real-time ledger",
    },
  ];

  const quickActions = [
    {
      title: "Collect Student Fee",
      desc: "Instant fee collection & receipt",
      icon: <FeesIcon />,
      color: "#4f46e5",
      bg: "#eef2ff",
      onClick: () => setQuickFeeOpen(true),
    },
    {
      title: "Mark Today's Attendance",
      desc: "1-click class attendance sheet",
      icon: <AttendanceIcon />,
      color: "#059669",
      bg: "#ecfdf5",
      onClick: () => router.push("/attendance"),
    },
    {
      title: "Enroll New Student",
      desc: "Fast admission & section assignment",
      icon: <StudentsIcon />,
      color: "#0284c7",
      bg: "#f0f9ff",
      onClick: () => router.push("/students"),
    },
    {
      title: "Enter Exam Marks",
      desc: "Spreadsheet marks entry grid",
      icon: <ExamIcon />,
      color: "#7c3aed",
      bg: "#f5f3ff",
      onClick: () => router.push("/examinations"),
    },
    {
      title: "Record Expense",
      desc: "Log operational voucher",
      icon: <ExpenseIcon />,
      color: "#d97706",
      bg: "#fffbeb",
      onClick: () => router.push("/expenses"),
    },
    {
      title: "Issue Library Book",
      desc: "Quick book loan circulation",
      icon: <LibraryIcon />,
      color: "#db2777",
      bg: "#fdf2f8",
      onClick: () => router.push("/library"),
    },
  ];

  return (
    <>
      <PageHeader
        title="Dashboard Overview"
        subtitle="Real-time school operations cockpit, quick action triggers, and setup guide."
        actionLabel="Data Import Wizard"
        actionIcon={<ImportIcon />}
        onAction={() => {
          if (typeof window !== "undefined") window.location.href = "/import";
        }}
      />

      {/* Omnisearch & Keyboard Shortcut Notice Banner */}
      <Paper
        variant="outlined"
        sx={{
          p: 2,
          mb: 3,
          borderRadius: 2.5,
          bgcolor: "linear-gradient(135deg, #f8fafc 0%, #edf2f7 100%)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 2,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Box sx={{ p: 1, borderRadius: 2, bgcolor: "#4f46e5", color: "#ffffff", display: "flex" }}>
            <QuickActionIcon fontSize="small" />
          </Box>
          <Box>
            <Typography variant="subtitle2" fontWeight={700}>
              Universal Command Palette Active
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Search any student, faculty member, or execute actions in 1 keystroke without leaving your screen.
            </Typography>
          </Box>
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Chip
            label="Press Ctrl + K"
            color="primary"
            variant="filled"
            sx={{ fontWeight: 700, borderRadius: 1.5, fontSize: "0.75rem" }}
          />
        </Box>
      </Paper>

      {/* Quick Action Operations Hub */}
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Typography variant="h6" fontWeight={800} color="#0f172a">
              Quick Operations Hub
            </Typography>
            <Chip label="1-Click Actions" size="small" color="primary" variant="outlined" sx={{ fontWeight: 600 }} />
          </Box>
          <Typography variant="caption" color="text.secondary">
            Execute common daily workflows without browsing menus
          </Typography>
        </Box>

        <Grid container spacing={2}>
          {quickActions.map((action, idx) => (
            <Grid item xs={12} sm={6} md={4} key={idx}>
              <Card
                variant="outlined"
                onClick={action.onClick}
                sx={{
                  borderRadius: 2.5,
                  cursor: "pointer",
                  transition: "all 0.2s ease-in-out",
                  border: "1px solid #e2e8f0",
                  "&:hover": {
                    borderColor: action.color,
                    boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.08), 0 4px 6px -4px rgba(0, 0, 0, 0.04)",
                    transform: "translateY(-2px)",
                  },
                }}
              >
                <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
                  <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                      <Box
                        sx={{
                          p: 1.25,
                          borderRadius: 2,
                          bgcolor: action.bg,
                          color: action.color,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {action.icon}
                      </Box>
                      <Box>
                        <Typography variant="subtitle2" fontWeight={700} color="#0f172a">
                          {action.title}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {action.desc}
                        </Typography>
                      </Box>
                    </Box>
                    <ArrowIcon sx={{ fontSize: 18, color: "#94a3b8" }} />
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* Operational Stats Grid */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h6" fontWeight={800} color="#0f172a" sx={{ mb: 2 }}>
          Live School Metrics
        </Typography>
        <Grid container spacing={3}>
          {stats.map((stat, idx) => (
            <Grid item xs={12} sm={6} md={3} key={idx}>
              <Card variant="outlined" sx={{ borderRadius: 3 }}>
                <CardContent sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <Box>
                    <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                      {stat.title}
                    </Typography>
                    {isLoading ? (
                      <>
                        <Skeleton variant="text" width={80} height={40} sx={{ my: 0.5 }} />
                        <Skeleton variant="text" width={120} height={20} />
                      </>
                    ) : (
                      <>
                        <Typography variant="h4" sx={{ fontWeight: 800, my: 0.5, color: "#0f172a" }}>
                          {stat.value}
                        </Typography>
                        <Typography variant="caption" color="success.main" sx={{ fontWeight: 600 }}>
                          {stat.change}
                        </Typography>
                      </>
                    )}
                  </Box>
                  <Box sx={{ p: 1.5, borderRadius: 2.5, bgcolor: "#f1f5f9" }}>{stat.icon}</Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* Setup Checklist */}
      <OnboardingChecklist />

      {/* Standalone Quick Fee Modal */}
      <QuickFeeModal
        open={quickFeeOpen}
        onClose={() => setQuickFeeOpen(false)}
      />
    </>
  );
}

export default function DashboardPage() {
  return (
    <DashboardLayout>
      <DashboardContent />
    </DashboardLayout>
  );
}
