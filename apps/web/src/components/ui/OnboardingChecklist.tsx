"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Box, Paper, Typography, LinearProgress, Button, IconButton, Collapse, Chip } from "@mui/material";
import {
  CheckCircle as CheckIcon,
  RadioButtonUnchecked as UncheckedIcon,
  ExpandMore as ExpandIcon,
  ExpandLess as CollapseIcon,
  AutoAwesome as SparklesIcon,
} from "@mui/icons-material";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { DashboardOverviewDTO } from "@school-erp/shared-types";

interface SetupStep {
  id: string;
  title: string;
  desc: string;
  href: string;
  actionLabel: string;
  completed?: boolean;
}

export const OnboardingChecklist: React.FC<{ initialStepsCompleted?: number }> = () => {
  const [expanded, setExpanded] = useState(true);

  const { data: overviewRes } = useQuery({
    queryKey: ["dashboard-overview"],
    queryFn: () => apiClient<DashboardOverviewDTO>("/dashboard/overview"),
  });
  const { data: yearsRes } = useQuery({
    queryKey: ["academic-years"],
    queryFn: () => apiClient<any[]>("/config/academic-years"),
  });
  const { data: classesRes } = useQuery({
    queryKey: ["class-sections"],
    queryFn: () => apiClient<any[]>("/config/class-sections"),
  });
  const { data: structuresRes } = useQuery({
    queryKey: ["fee-structures"],
    queryFn: () => apiClient<any[]>("/fees/structures"),
  });

  const overview = overviewRes?.data;
  const hasAcademicSetup = (yearsRes?.data?.length || 0) > 0 && (classesRes?.data?.length || 0) > 0;
  const hasTeachers = (overview?.activeTeachers || 0) > 0;
  const hasStudents = (overview?.totalStudents || 0) > 0;
  const hasFees = (structuresRes?.data?.length || 0) > 0;

  const steps: SetupStep[] = [
    {
      id: "academic-year",
      title: "1. Academic Year, School Profile & Classes",
      desc: "Set your school profile, active academic year, classes/sections, and master subjects.",
      href: "/config",
      actionLabel: hasAcademicSetup ? "Manage Master Data" : "Configure Master Data",
      completed: hasAcademicSetup,
    },
    {
      id: "teachers",
      title: "2. Register Teachers & Faculty",
      desc: "Add faculty members, assign class teachers, and link portal login accounts.",
      href: "/teachers",
      actionLabel: hasTeachers ? "Manage Staff" : "Add Staff",
      completed: hasTeachers,
    },
    {
      id: "students",
      title: "3. Enroll Students or Bulk Import",
      desc: "Enroll individual student profiles or import existing rosters from Excel/CSV.",
      href: "/students",
      actionLabel: hasStudents ? "View Students" : "Enroll Students",
      completed: hasStudents,
    },
    {
      id: "fees",
      title: "4. Setup Fee Heads & Class Structures",
      desc: "Configure tuition, transport, and term fee structures for automatic billing.",
      href: "/fees",
      actionLabel: hasFees ? "Manage Fees" : "Configure Fees",
      completed: hasFees,
    },
  ];

  const completedCount = steps.filter((s) => s.completed).length;
  const progressPct = Math.round((completedCount / steps.length) * 100);

  return (
    <Paper
      elevation={0}
      variant="outlined"
      sx={{
        p: 3,
        mb: 4,
        borderRadius: 3,
        borderColor: "#cbd5e1",
        background: "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)",
      }}
    >
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: 2,
              backgroundColor: "#eef2ff",
              color: "#4f46e5",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <SparklesIcon fontSize="small" />
          </Box>
          <Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Typography variant="subtitle1" fontWeight={700} color="#0f172a">
                School Setup Guide
              </Typography>
              <Chip
                label={`${completedCount}/${steps.length} Completed`}
                size="small"
                color={completedCount === steps.length ? "success" : "primary"}
                variant="outlined"
                sx={{ fontWeight: 700, fontSize: "0.7rem" }}
              />
            </Box>
            <Typography variant="caption" color="#64748b">
              Follow these recommended steps to initialize your school portal.
            </Typography>
          </Box>
        </Box>

        <IconButton size="small" onClick={() => setExpanded(!expanded)}>
          {expanded ? <CollapseIcon /> : <ExpandIcon />}
        </IconButton>
      </Box>

      <LinearProgress variant="determinate" value={progressPct} sx={{ mt: 2, height: 6, borderRadius: 3 }} />

      <Collapse in={expanded} timeout="auto" unmountOnExit sx={{ mt: 2 }}>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2, pt: 1 }}>
          {steps.map((step) => (
            <Paper
              key={step.id}
              variant="outlined"
              sx={{
                p: 2,
                borderRadius: 2,
                backgroundColor: "#ffffff",
                borderColor: step.completed ? "#bbf7d0" : "#e2e8f0",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                height: "100%",
              }}
            >
              <Box>
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 0.5 }}>
                  <Typography variant="subtitle2" fontWeight={700} color="#0f172a">
                    {step.title}
                  </Typography>
                  {step.completed ? (
                    <CheckIcon color="success" fontSize="small" />
                  ) : (
                    <UncheckedIcon sx={{ color: "#cbd5e1" }} fontSize="small" />
                  )}
                </Box>
                <Typography variant="body2" color="#64748b" fontSize="0.8rem" sx={{ mb: 2 }}>
                  {step.desc}
                </Typography>
              </Box>
              <Button
                component={Link}
                href={step.href}
                size="small"
                variant={step.completed ? "text" : "outlined"}
                sx={{
                  alignSelf: "flex-start",
                  borderRadius: 1.5,
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  textTransform: "none",
                }}
              >
                {step.actionLabel}
              </Button>
            </Paper>
          ))}
        </Box>
      </Collapse>
    </Paper>
  );
};
