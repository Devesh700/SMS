"use client";

import React from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  CircularProgress,
} from "@mui/material";
import { WarningAmber as WarningIcon, ErrorOutline as DangerIcon, InfoOutlined as InfoIcon } from "@mui/icons-material";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message?: string;
  description?: string;
  impactNotice?: string;
  severity?: "warning" | "danger" | "info";
  confirmText?: string;
  cancelText?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel?: () => void;
  onClose?: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  message,
  description,
  impactNotice,
  severity = "danger",
  confirmText = "Confirm Action",
  cancelText = "Cancel",
  loading = false,
  onConfirm,
  onCancel,
  onClose,
}) => {
  const effectiveMessage = description || message || "";
  const effectiveClose = onClose || onCancel || (() => {});

  const getSeverityIcon = () => {
    switch (severity) {
      case "danger":
        return <DangerIcon sx={{ fontSize: 32, color: "#ef4444" }} />;
      case "warning":
        return <WarningIcon sx={{ fontSize: 32, color: "#f59e0b" }} />;
      default:
        return <InfoIcon sx={{ fontSize: 32, color: "#3b82f6" }} />;
    }
  };

  const getConfirmButtonColor = () => {
    switch (severity) {
      case "danger":
        return "error";
      case "warning":
        return "warning";
      default:
        return "primary";
    }
  };

  return (
    <Dialog open={open} onClose={effectiveClose} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3, p: 1 } }}>
      <DialogTitle sx={{ pb: 1 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: 2,
              backgroundColor: severity === "danger" ? "#fef2f2" : severity === "warning" ? "#fffbeb" : "#eff6ff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {getSeverityIcon()}
          </Box>
          <Typography variant="h6" fontWeight={700} color="#0f172a">
            {title}
          </Typography>
        </Box>
      </DialogTitle>
      <DialogContent sx={{ py: 1 }}>
        <Typography variant="body2" color="#475569" sx={{ mb: 1.5 }}>
          {effectiveMessage}
        </Typography>

        {impactNotice && (
          <Box
            sx={{
              p: 1.5,
              borderRadius: 2,
              backgroundColor: severity === "danger" ? "#fef2f2" : "#f8fafc",
              border: `1px solid ${severity === "danger" ? "#fca5a5" : "#e2e8f0"}`,
            }}
          >
            <Typography variant="caption" fontWeight={600} color={severity === "danger" ? "#991b1b" : "#475569"}>
              ⚠️ Traceability Impact: {impactNotice}
            </Typography>
          </Box>
        )}
      </DialogContent>
      <DialogActions sx={{ pt: 2, px: 3, pb: 2 }}>
        <Button onClick={onCancel} disabled={loading} variant="outlined" sx={{ borderRadius: 2, textTransform: "none" }}>
          {cancelText}
        </Button>
        <Button
          onClick={onConfirm}
          disabled={loading}
          variant="contained"
          color={getConfirmButtonColor()}
          sx={{ borderRadius: 2, px: 2.5, textTransform: "none", fontWeight: 600 }}
        >
          {loading ? <CircularProgress size={20} color="inherit" /> : confirmText}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
