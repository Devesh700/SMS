"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  Box,
  AppBar,
  Toolbar,
  Typography,
  Avatar,
  IconButton,
  Menu,
  MenuItem,
  Chip,
  CircularProgress,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { Logout as LogoutIcon, AccountCircle, Menu as MenuIcon, Search as SearchIcon, Payments as PaymentsIcon } from "@mui/icons-material";
import { Sidebar } from "./Sidebar";
import { Role, UserDTO, StudentDTO } from "@school-erp/shared-types";
import { apiClient } from "@/lib/api-client";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { CommandPalette } from "@/components/ui/CommandPalette";
import { QuickFeeModal } from "@/components/ui/QuickFeeModal";
import { Button } from "@mui/material";

const CurrentUserContext = createContext<UserDTO | null>(null);
export const useCurrentUser = () => useContext(CurrentUserContext);

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [currentUser, setCurrentUser] = useState<UserDTO | null>(null);
  const [loading, setLoading] = useState(true);

  // Command palette and Quick Fee states
  const [cmdOpen, setCmdOpen] = useState(false);
  const [feeOpen, setFeeOpen] = useState(false);
  const [feeStudent, setFeeStudent] = useState<StudentDTO | null>(null);

  // Global Ctrl+K / Cmd+K listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await apiClient<UserDTO>("/auth/me");
        if (res.success && res.data) {
          setCurrentUser(res.data);
        } else {
          router.push("/login");
        }
      } catch (err) {
        router.push("/login");
      } finally {
        setLoading(false);
      }
    }
    checkAuth();
  }, [router]);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = async () => {
    await apiClient("/auth/logout", { method: "POST" });
    queryClient.clear();
    router.push("/login");
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", backgroundColor: "#f8fafc" }}>
        <CircularProgress color="primary" />
      </Box>
    );
  }

  if (!currentUser) {
    return null;
  }

  const userRole = currentUser.role as Role;

  return (
    <CurrentUserContext.Provider value={currentUser}>
      <Box sx={{ display: "flex", minHeight: "100vh", backgroundColor: "#f8fafc" }}>
      <Sidebar role={userRole} mobileOpen={mobileOpen} onMobileClose={handleDrawerToggle} />

      <Box sx={{ flexGrow: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <AppBar
          position="static"
          elevation={0}
          sx={{
            backgroundColor: "#ffffff",
            borderBottom: "1px solid #e2e8f0",
            color: "#0f172a",
          }}
        >
          <Toolbar sx={{ justifyContent: "space-between", gap: 2 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
              {isMobile && (
                <IconButton color="inherit" aria-label="open drawer" edge="start" onClick={handleDrawerToggle} sx={{ mr: 1 }}>
                  <MenuIcon />
                </IconButton>
              )}
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: "#0f172a" }}>
                {currentUser.school?.name || "SchoolERP Portal"}
              </Typography>
              <Chip label={currentUser.role} size="small" color="primary" variant="outlined" sx={{ fontWeight: 600 }} />
            </Box>

            {/* Omnisearch & Quick Action Trigger */}
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
              <Button
                variant="outlined"
                size="small"
                startIcon={<SearchIcon fontSize="small" sx={{ color: "#64748b" }} />}
                onClick={() => setCmdOpen(true)}
                sx={{
                  bgcolor: "#f8fafc",
                  borderColor: "#e2e8f0",
                  color: "#64748b",
                  textTransform: "none",
                  px: 2,
                  py: 0.6,
                  borderRadius: 2.5,
                  display: { xs: "none", sm: "flex" },
                  alignItems: "center",
                  gap: 1.5,
                  fontSize: "0.85rem",
                  "&:hover": {
                    bgcolor: "#f1f5f9",
                    borderColor: "#cbd5e1",
                    color: "#0f172a",
                  },
                }}
              >
                <span>Search students, faculty, actions...</span>
                <Chip
                  label="Ctrl+K"
                  size="small"
                  sx={{
                    height: 18,
                    fontSize: "0.65rem",
                    fontWeight: 700,
                    bgcolor: "#e2e8f0",
                    color: "#475569",
                  }}
                />
              </Button>

              <Button
                variant="contained"
                size="small"
                color="primary"
                startIcon={<PaymentsIcon />}
                onClick={() => {
                  setFeeStudent(null);
                  setFeeOpen(true);
                }}
                sx={{
                  borderRadius: 2,
                  fontWeight: 600,
                  fontSize: "0.8rem",
                  display: { xs: "none", md: "flex" },
                  textTransform: "none",
                }}
              >
                Quick Pay
              </Button>

              <IconButton
                onClick={() => setCmdOpen(true)}
                sx={{ display: { xs: "flex", sm: "none" }, color: "#64748b" }}
              >
                <SearchIcon />
              </IconButton>
            </Box>

            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: 500, color: "#64748b", display: { xs: "none", sm: "block" } }}>
                {currentUser.email}
              </Typography>
              <IconButton onClick={handleMenuOpen} size="small">
                <Avatar sx={{ width: 34, height: 34, bgcolor: "#4f46e5", fontSize: "0.875rem", fontWeight: 700 }}>
                  {currentUser.email[0].toUpperCase()}
                </Avatar>
              </IconButton>
              <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={handleMenuClose}
                transformOrigin={{ horizontal: "right", vertical: "top" }}
                anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
              >
                <MenuItem disabled sx={{ opacity: 1, color: "#0f172a" }}>
                  <AccountCircle sx={{ mr: 1, fontSize: 20 }} /> {currentUser.email}
                </MenuItem>
                <MenuItem onClick={handleLogout} sx={{ color: "error.main", fontWeight: 600 }}>
                  <LogoutIcon sx={{ mr: 1, fontSize: 20 }} /> Sign Out
                </MenuItem>
              </Menu>
            </Box>
          </Toolbar>
        </AppBar>

        <Box component="main" sx={{ flexGrow: 1, p: { xs: 2, sm: 3, md: 4 } }}>
          {children}
        </Box>

        {/* Global Command Palette */}
        <CommandPalette
          open={cmdOpen}
          onClose={() => setCmdOpen(false)}
          onOpenQuickFee={(student) => {
            setFeeStudent(student || null);
            setFeeOpen(true);
          }}
        />

        {/* Global Quick Fee Modal */}
        <QuickFeeModal
          open={feeOpen}
          onClose={() => {
            setFeeOpen(false);
            setFeeStudent(null);
          }}
          initialStudent={feeStudent}
        />
      </Box>
    </Box>
    </CurrentUserContext.Provider>
  );
};
