"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  Box,
  Divider,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import {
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
  Security as AuditIcon,
} from "@mui/icons-material";
import { Role, ROLE_PERMISSIONS } from "@school-erp/shared-types";

export const DRAWER_WIDTH = 260;

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  permission?: string;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/", icon: <DashboardIcon /> },
  { label: "Students", href: "/students", icon: <StudentsIcon />, permission: "student:read" },
  { label: "Teachers / Staff", href: "/teachers", icon: <TeachersIcon />, permission: "teacher:read" },
  { label: "Attendance", href: "/attendance", icon: <AttendanceIcon />, permission: "attendance:read" },
  { label: "Fees", href: "/fees", icon: <FeesIcon />, permission: "fee:read" },
  { label: "Expenses", href: "/expenses", icon: <ExpenseIcon />, permission: "expense:read" },
  { label: "Payroll", href: "/payroll", icon: <PayrollIcon />, permission: "payroll:read" },
  { label: "Examinations", href: "/examinations", icon: <ExamIcon />, permission: "exam:read" },
  { label: "Courses", href: "/courses", icon: <CoursesIcon />, permission: "config:read" },
  { label: "Library", href: "/library", icon: <LibraryIcon />, permission: "book:read" },
  { label: "Enquiries", href: "/enquiries", icon: <EnquiriesIcon />, permission: "enquiry:read" },
  { label: "Audit Logs", href: "/audit", icon: <AuditIcon />, permission: "audit:read" },
  { label: "Data Import", href: "/import", icon: <ImportIcon />, permission: "import:manage" },
  { label: "System Config", href: "/config", icon: <ConfigIcon />, permission: "config:write" },
  { label: "Administration", href: "/admin", icon: <AdminIcon />, permission: "school:manage" },
];

interface SidebarProps {
  role?: Role;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ role = Role.SCHOOL_ADMIN, mobileOpen = false, onMobileClose }) => {
  const pathname = usePathname();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const allowedPermissions = ROLE_PERMISSIONS[role] || [];

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.permission || allowedPermissions.includes(item.permission as any)
  );

  const drawerContent = (
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <Toolbar sx={{ px: 3, display: "flex", alignItems: "center", gap: 1.5 }}>
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: 2,
            background: "linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 800,
            fontSize: "1.2rem",
            color: "#ffffff",
          }}
        >
          S
        </Box>
        <Typography variant="h6" sx={{ fontWeight: 700, color: "#ffffff", letterSpacing: "-0.5px" }}>
          SchoolERP
        </Typography>
      </Toolbar>
      <Divider sx={{ borderColor: "#1e293b" }} />
      <Box sx={{ flexGrow: 1, overflow: "auto", py: 2 }}>
        <List disablePadding>
          {visibleItems.map((item) => {
            const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <ListItem key={item.href} disablePadding sx={{ mb: 0.5, px: 2 }}>
                <ListItemButton
                  component={Link}
                  href={item.href}
                  selected={active}
                  onClick={isMobile && onMobileClose ? onMobileClose : undefined}
                  sx={{
                    borderRadius: 2,
                    color: active ? "#ffffff" : "#94a3b8",
                    backgroundColor: active ? "#1e293b !important" : "transparent",
                    "&:hover": {
                      backgroundColor: "#1e293b",
                      color: "#ffffff",
                    },
                  }}
                >
                  <ListItemIcon sx={{ color: active ? "#818cf8" : "#64748b", minWidth: 40 }}>{item.icon}</ListItemIcon>
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{ fontSize: "0.875rem", fontWeight: active ? 600 : 500 }}
                  />
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
      </Box>
    </Box>
  );

  if (isMobile) {
    return (
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onMobileClose}
        ModalProps={{ keepMounted: true }}
        sx={{
          [`& .MuiDrawer-paper`]: {
            width: DRAWER_WIDTH,
            boxSizing: "border-box",
            backgroundColor: "#0f172a",
            color: "#f8fafc",
          },
        }}
      >
        {drawerContent}
      </Drawer>
    );
  }

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: DRAWER_WIDTH,
        flexShrink: 0,
        [`& .MuiDrawer-paper`]: {
          width: DRAWER_WIDTH,
          boxSizing: "border-box",
          backgroundColor: "#0f172a",
          color: "#f8fafc",
          borderRight: "none",
        },
      }}
    >
      {drawerContent}
    </Drawer>
  );
};
