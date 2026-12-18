"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  Box,
  InputBase,
  Typography,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Chip,
  Divider,
  CircularProgress,
  Paper,
} from "@mui/material";
import {
  Search as SearchIcon,
  Dashboard as DashboardIcon,
  People as StudentsIcon,
  School as TeachersIcon,
  EventAvailable as AttendanceIcon,
  Payments as FeesIcon,
  ReceiptLong as ExpenseIcon,
  AccountBalanceWallet as PayrollIcon,
  Assignment as ExamIcon,
  Book as CoursesIcon,
  LocalLibrary as LibraryIcon,
  ContactPhone as EnquiriesIcon,
  FileUpload as ImportIcon,
  Settings as ConfigIcon,
  AdminPanelSettings as AdminIcon,
  PersonAdd as AddStudentIcon,
  AddCircleOutline as QuickActionIcon,
  Payment as PayFeeIcon,
} from "@mui/icons-material";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { StudentDTO, TeacherDTO } from "@school-erp/shared-types";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onOpenQuickFee?: (student?: StudentDTO) => void;
}

interface CommandItem {
  id: string;
  label: string;
  category: "Actions" | "Navigation" | "Students" | "Faculty";
  icon: React.ReactNode;
  subtitle?: string;
  badge?: string;
  action: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  onOpenQuickFee,
}) => {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  // Live queries for students and faculty when query is entered
  const { data: studentsRes, isLoading: loadingStudents } = useQuery({
    queryKey: ["cmd-students", query],
    queryFn: () => apiClient<StudentDTO[]>(`/students?search=${encodeURIComponent(query)}&limit=5`),
    enabled: open && query.trim().length >= 2,
  });

  const { data: teachersRes, isLoading: loadingTeachers } = useQuery({
    queryKey: ["cmd-teachers", query],
    queryFn: () => apiClient<TeacherDTO[]>(`/teachers?search=${encodeURIComponent(query)}&limit=5`),
    enabled: open && query.trim().length >= 2,
  });

  const students = studentsRes?.data || [];
  const teachers = teachersRes?.data || [];

  // Build items list
  const defaultActions: CommandItem[] = [
    {
      id: "act-collect-fee",
      label: "Quick Collect Fee",
      subtitle: "Collect tuition dues & issue receipt in 1 step",
      category: "Actions",
      icon: <PayFeeIcon color="primary" />,
      badge: "Action",
      action: () => {
        onClose();
        if (onOpenQuickFee) onOpenQuickFee();
      },
    },
    {
      id: "act-mark-attendance",
      label: "Mark Today's Attendance",
      subtitle: "Record student or faculty attendance",
      category: "Actions",
      icon: <AttendanceIcon color="success" />,
      badge: "Action",
      action: () => {
        onClose();
        router.push("/attendance");
      },
    },
    {
      id: "act-new-student",
      label: "Enroll New Student",
      subtitle: "Register student admission & profile",
      category: "Actions",
      icon: <AddStudentIcon color="info" />,
      badge: "Action",
      action: () => {
        onClose();
        router.push("/students");
      },
    },
    {
      id: "act-new-expense",
      label: "Record Expense Voucher",
      subtitle: "Submit or approve operational expenditure",
      category: "Actions",
      icon: <ExpenseIcon color="warning" />,
      badge: "Action",
      action: () => {
        onClose();
        router.push("/expenses");
      },
    },
    {
      id: "act-enter-marks",
      label: "Enter Examination Marks",
      subtitle: "Spreadsheet marks entry per subject",
      category: "Actions",
      icon: <ExamIcon color="secondary" />,
      badge: "Action",
      action: () => {
        onClose();
        router.push("/examinations");
      },
    },
    {
      id: "act-issue-book",
      label: "Issue Library Book",
      subtitle: "Circulate book copy to student",
      category: "Actions",
      icon: <LibraryIcon color="primary" />,
      badge: "Action",
      action: () => {
        onClose();
        router.push("/library");
      },
    },
  ];

  const navigationPages: CommandItem[] = [
    { id: "nav-dashboard", label: "Dashboard Overview", category: "Navigation", icon: <DashboardIcon />, action: () => { onClose(); router.push("/"); } },
    { id: "nav-students", label: "Students Directory", category: "Navigation", icon: <StudentsIcon />, action: () => { onClose(); router.push("/students"); } },
    { id: "nav-teachers", label: "Teachers & Staff Directory", category: "Navigation", icon: <TeachersIcon />, action: () => { onClose(); router.push("/teachers"); } },
    { id: "nav-attendance", label: "Attendance Portal", category: "Navigation", icon: <AttendanceIcon />, action: () => { onClose(); router.push("/attendance"); } },
    { id: "nav-fees", label: "Fee Management & Ledgers", category: "Navigation", icon: <FeesIcon />, action: () => { onClose(); router.push("/fees"); } },
    { id: "nav-expenses", label: "Expenses & Approvals", category: "Navigation", icon: <ExpenseIcon />, action: () => { onClose(); router.push("/expenses"); } },
    { id: "nav-payroll", label: "Monthly Staff Payroll", category: "Navigation", icon: <PayrollIcon />, action: () => { onClose(); router.push("/payroll"); } },
    { id: "nav-exams", label: "Examinations & Marksheets", category: "Navigation", icon: <ExamIcon />, action: () => { onClose(); router.push("/examinations"); } },
    { id: "nav-courses", label: "Courses & Subjects Catalog", category: "Navigation", icon: <CoursesIcon />, action: () => { onClose(); router.push("/courses"); } },
    { id: "nav-library", label: "Library & Book Loans", category: "Navigation", icon: <LibraryIcon />, action: () => { onClose(); router.push("/library"); } },
    { id: "nav-enquiries", label: "Admission Enquiries", category: "Navigation", icon: <EnquiriesIcon />, action: () => { onClose(); router.push("/enquiries"); } },
    { id: "nav-import", label: "Data Import Wizard", category: "Navigation", icon: <ImportIcon />, action: () => { onClose(); router.push("/import"); } },
    { id: "nav-config", label: "System Configuration", category: "Navigation", icon: <ConfigIcon />, action: () => { onClose(); router.push("/config"); } },
    { id: "nav-admin", label: "School Administration", category: "Navigation", icon: <AdminIcon />, action: () => { onClose(); router.push("/admin"); } },
  ];

  const studentItems: CommandItem[] = students.map((s) => ({
    id: `student-${s.id}`,
    label: `${s.firstName} ${s.lastName}`,
    subtitle: `Adm: ${s.admissionNo} • Status: ${s.status}`,
    category: "Students",
    icon: <StudentsIcon color="primary" />,
    badge: "Student",
    action: () => {
      onClose();
      router.push(`/students/${s.id}`);
    },
  }));

  const facultyItems: CommandItem[] = teachers.map((t) => ({
    id: `faculty-${t.id}`,
    label: `${t.firstName} ${t.lastName}`,
    subtitle: t.user?.email || t.qualification || "Faculty Member",
    category: "Faculty",
    icon: <TeachersIcon color="secondary" />,
    badge: "Faculty",
    action: () => {
      onClose();
      router.push(`/teachers/${t.id}`);
    },
  }));

  // Filter actions & navigation by query
  const qLower = query.toLowerCase().trim();
  const filteredActions = defaultActions.filter(
    (a) => a.label.toLowerCase().includes(qLower) || (a.subtitle && a.subtitle.toLowerCase().includes(qLower))
  );
  const filteredNav = navigationPages.filter((n) => n.label.toLowerCase().includes(qLower));

  const allItems: CommandItem[] = [
    ...filteredActions,
    ...studentItems,
    ...facultyItems,
    ...filteredNav,
  ];

  // Handle keyboard navigation
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < allItems.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : allItems.length - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (allItems[selectedIndex]) {
        allItems[selectedIndex].action();
      }
    } else if (e.key === "Escape") {
      onClose();
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
          overflow: "hidden",
          top: "-15%",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
        },
      }}
    >
      {/* Top Search Input */}
      <Box
        sx={{
          p: 2,
          display: "flex",
          alignItems: "center",
          gap: 1.5,
          borderBottom: "1px solid #e2e8f0",
        }}
      >
        <SearchIcon sx={{ color: "#64748b", fontSize: 24 }} />
        <InputBase
          autoFocus
          fullWidth
          placeholder="Type a command, search students, faculty, or jump to page..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          sx={{ fontSize: "1rem", fontWeight: 500 }}
        />
        {(loadingStudents || loadingTeachers) && <CircularProgress size={18} color="inherit" />}
        <Chip
          label="ESC"
          size="small"
          variant="outlined"
          sx={{ fontSize: "0.7rem", fontWeight: 700, color: "#94a3b8", height: 22 }}
        />
      </Box>

      {/* Results List */}
      <List
        ref={listRef}
        sx={{
          maxHeight: 380,
          overflowY: "auto",
          py: 1,
          px: 1,
        }}
      >
        {allItems.length === 0 ? (
          <Box sx={{ py: 5, textAlign: "center", color: "#64748b" }}>
            <Typography variant="body2">No matching actions, students, or pages found.</Typography>
          </Box>
        ) : (
          allItems.map((item, index) => {
            const isSelected = index === selectedIndex;
            return (
              <ListItem key={item.id} disablePadding sx={{ mb: 0.5 }}>
                <ListItemButton
                  selected={isSelected}
                  onClick={item.action}
                  onMouseEnter={() => setSelectedIndex(index)}
                  sx={{
                    borderRadius: 2,
                    py: 1,
                    px: 1.5,
                    backgroundColor: isSelected ? "#f1f5f9 !important" : "transparent",
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 36, color: isSelected ? "primary.main" : "#64748b" }}>
                    {item.icon}
                  </ListItemIcon>
                  <ListItemText
                    primary={item.label}
                    secondary={item.subtitle}
                    primaryTypographyProps={{
                      fontSize: "0.875rem",
                      fontWeight: isSelected ? 700 : 500,
                      color: isSelected ? "#0f172a" : "#334155",
                    }}
                    secondaryTypographyProps={{ fontSize: "0.75rem", color: "#64748b" }}
                  />
                  {item.badge && (
                    <Chip
                      label={item.badge}
                      size="small"
                      color={
                        item.badge === "Action"
                          ? "primary"
                          : item.badge === "Student"
                          ? "success"
                          : "default"
                      }
                      variant="outlined"
                      sx={{ fontSize: "0.7rem", height: 20, fontWeight: 600 }}
                    />
                  )}
                </ListItemButton>
              </ListItem>
            );
          })
        )}
      </List>

      {/* Footer shortcut hints */}
      <Box
        sx={{
          px: 2,
          py: 1,
          bgcolor: "#f8fafc",
          borderTop: "1px solid #e2e8f0",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: "0.75rem",
          color: "#64748b",
        }}
      >
        <Box sx={{ display: "flex", gap: 2 }}>
          <span>
            <strong style={{ color: "#0f172a" }}>↑↓</strong> to navigate
          </span>
          <span>
            <strong style={{ color: "#0f172a" }}>↵</strong> to select
          </span>
          <span>
            <strong style={{ color: "#0f172a" }}>esc</strong> to close
          </span>
        </Box>
        <Typography variant="caption" sx={{ color: "#94a3b8" }}>
          SchoolERP Omnisearch
        </Typography>
      </Box>
    </Dialog>
  );
};
