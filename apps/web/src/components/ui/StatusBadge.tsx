import React from "react";
import { Chip } from "@mui/material";

interface StatusBadgeProps {
  status: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  let color: "default" | "primary" | "secondary" | "error" | "info" | "success" | "warning" = "default";

  switch (status.toUpperCase()) {
    case "ACTIVE":
    case "PAID":
    case "PRESENT":
    case "APPROVED":
    case "COMPLETED":
      color = "success";
      break;
    case "PENDING":
    case "PARTIAL":
    case "LATE":
    case "DRAFT":
      color = "warning";
      break;
    case "ABSENT":
    case "REJECTED":
    case "FAILED":
    case "DROPPED":
      color = "error";
      break;
    case "TRANSFERRED":
    case "ALUMNI":
      color = "info";
      break;
    default:
      color = "default";
  }

  return <Chip label={status} size="small" color={color} variant="outlined" sx={{ fontWeight: 600, fontSize: "0.75rem" }} />;
};
