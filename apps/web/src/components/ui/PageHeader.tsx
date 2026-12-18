"use client";

import React from "react";
import Link from "next/link";
import { Box, Typography, Breadcrumbs, Link as MuiLink, Button } from "@mui/material";
import { NavigateNext as NavigateNextIcon, Home as HomeIcon } from "@mui/icons-material";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  breadcrumbs?: BreadcrumbItem[];
  actionLabel?: string;
  actionText?: string;
  onAction?: () => void;
  onActionClick?: () => void;
  actionIcon?: React.ReactNode;
  children?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  breadcrumbs = [],
  actionLabel,
  actionText,
  onAction,
  onActionClick,
  actionIcon,
  children,
}) => {
  const effectiveActionLabel = actionText || actionLabel;
  const effectiveOnAction = onActionClick || onAction;

  return (
    <Box sx={{ mb: 3 }}>
      {breadcrumbs.length > 0 && (
        <Breadcrumbs
          separator={<NavigateNextIcon fontSize="small" sx={{ color: "#94a3b8" }} />}
          aria-label="breadcrumb"
          sx={{ mb: 1.5 }}
        >
          <MuiLink
            component={Link}
            href="/"
            sx={{
              display: "flex",
              alignItems: "center",
              color: "#64748b",
              fontSize: "0.85rem",
              fontWeight: 500,
              textDecoration: "none",
              "&:hover": { color: "#4f46e5" },
            }}
          >
            <HomeIcon sx={{ mr: 0.5, fontSize: 16 }} />
            Dashboard
          </MuiLink>
          {breadcrumbs.map((item, index) => {
            const isLast = index === breadcrumbs.length - 1;
            if (isLast || !item.href) {
              return (
                <Typography key={item.label} sx={{ fontSize: "0.85rem", fontWeight: 600, color: "#0f172a" }}>
                  {item.label}
                </Typography>
              );
            }
            return (
              <MuiLink
                key={item.label}
                component={Link}
                href={item.href}
                sx={{
                  fontSize: "0.85rem",
                  fontWeight: 500,
                  color: "#64748b",
                  textDecoration: "none",
                  "&:hover": { color: "#4f46e5" },
                }}
              >
                {item.label}
              </MuiLink>
            );
          })}
        </Breadcrumbs>
      )}

      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 2 }}>
        <Box>
          <Typography variant="h4" fontWeight={800} color="#0f172a" letterSpacing="-0.5px">
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="body2" color="#64748b" sx={{ mt: 0.5 }}>
              {subtitle}
            </Typography>
          )}
        </Box>

        {children}

        {effectiveActionLabel && effectiveOnAction && (
          <Button
            variant="contained"
            color="primary"
            startIcon={actionIcon}
            onClick={effectiveOnAction}
            sx={{
              borderRadius: 2,
              px: 2.5,
              py: 1,
              fontWeight: 600,
              textTransform: "none",
              background: "linear-gradient(135deg, #4f46e5 0%, #3730a3 100%)",
              boxShadow: "0 4px 6px -1px rgba(79, 70, 229, 0.2)",
            }}
          >
            {effectiveActionLabel}
          </Button>
        )}
      </Box>
    </Box>
  );
};

