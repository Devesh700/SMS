"use client";

import React from "react";
import { Box, Typography, Button, Paper, SvgIconProps } from "@mui/material";
import { Inbox as DefaultIcon, Add as AddIcon } from "@mui/icons-material";

interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: React.ReactElement<SvgIconProps>;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title = "No Data Found",
  description = "There are currently no records registered in this view.",
  icon,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
}) => {
  return (
    <Paper
      variant="outlined"
      sx={{
        p: 5,
        textAlign: "center",
        borderRadius: 3,
        borderStyle: "dashed",
        borderColor: "#cbd5e1",
        backgroundColor: "#fafafa",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        my: 2,
      }}
    >
      <Box
        sx={{
          width: 56,
          height: 56,
          borderRadius: 3,
          backgroundColor: "#eeef2",
          color: "#4f46e5",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          mb: 2,
          boxShadow: "0 4px 6px -1px rgba(99, 102, 241, 0.1)",
        }}
      >
        {icon ? React.cloneElement(icon, { sx: { fontSize: 32 } }) : <DefaultIcon sx={{ fontSize: 32 }} />}
      </Box>

      <Typography variant="h6" fontWeight={700} color="#0f172a" gutterBottom>
        {title}
      </Typography>

      <Typography variant="body2" color="#64748b" sx={{ maxWidth: 420, mb: 3, lineHeight: 1.6 }}>
        {description}
      </Typography>

      <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap", justifyContent: "center" }}>
        {secondaryActionLabel && onSecondaryAction && (
          <Button variant="outlined" color="primary" onClick={onSecondaryAction} sx={{ borderRadius: 2, fontWeight: 600, px: 2.5 }}>
            {secondaryActionLabel}
          </Button>
        )}
        {actionLabel && onAction && (
          <Button
            variant="contained"
            color="primary"
            startIcon={<AddIcon />}
            onClick={onAction}
            sx={{
              borderRadius: 2,
              fontWeight: 600,
              px: 3,
              background: "linear-gradient(135deg, #4f46e5 0%, #3730a3 100%)",
            }}
          >
            {actionLabel}
          </Button>
        )}
      </Box>
    </Paper>
  );
};
