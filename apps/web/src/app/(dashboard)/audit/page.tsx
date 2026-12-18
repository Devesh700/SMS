"use client";

import React, { useState } from "react";
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Paper,
  Divider,
  Chip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from "@mui/material";
import { Security as AuditIcon, Visibility as ViewIcon } from "@mui/icons-material";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { DataTable, Column } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { AuditLogDTO } from "@school-erp/shared-types";

const ENTITY_OPTIONS = [
  "School",
  "AcademicYear",
  "ClassSection",
  "Subject",
  "Student",
  "Teacher",
  "TeacherQualification",
  "TeacherSalaryHistory",
  "ClassSubjectMapping",
  "FeeHead",
  "FeeStructure",
  "FeePayment",
  "Receipt",
  "StudentFeeDiscount",
  "StudentFeeLedger",
  "Expense",
  "Payroll",
  "PayrollBatch",
  "Exam",
  "ExamResult",
  "Book",
  "BookIssue",
  "Enquiry",
  "StudentAttendance",
  "StudentAttendanceBatch",
  "TeacherAttendanceBatch",
  "ImportJob",
];

const ACTION_OPTIONS = ["CREATE", "UPDATE", "DELETE"];

export default function AuditPage() {
  const [page, setPage] = useState(1);
  const [entityFilter, setEntityFilter] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [selectedLog, setSelectedLog] = useState<AuditLogDTO | null>(null);

  const queryParams = new URLSearchParams({
    page: String(page),
    limit: "20",
    ...(entityFilter ? { entity: entityFilter } : {}),
    ...(actionFilter ? { action: actionFilter } : {}),
  });

  const { data: logsRes, isLoading } = useQuery({
    queryKey: ["audit-logs", page, entityFilter, actionFilter],
    queryFn: () => apiClient<{ logs: AuditLogDTO[]; total: number; totalPages?: number }>(`/audit?${queryParams.toString()}`),
  });

  const logs = logsRes?.data?.logs || [];
  const total = logsRes?.data?.total || 0;
  const totalPages = logsRes?.data?.totalPages || Math.max(1, Math.ceil(total / 20));

  const getActionColor = (action: string) => {
    const upper = String(action).toUpperCase();
    if (upper.includes("CREATE") || upper.includes("ISSUE") || upper.includes("PAYMENT")) return "success";
    if (upper.includes("UPDATE") || upper.includes("STATUS") || upper.includes("RETURN")) return "info";
    if (upper.includes("DELETE") || upper.includes("CANCEL")) return "error";
    return "default";
  };

  const columns: Column<AuditLogDTO>[] = [
    {
      id: "action",
      label: "Action",
      minWidth: 120,
      format: (val) => <Chip label={val} color={getActionColor(val) as any} size="small" sx={{ fontWeight: 700 }} />,
    },
    {
      id: "entity",
      label: "Target Entity",
      minWidth: 160,
      format: (val, row) => (
        <Typography variant="body2" fontWeight={600}>
          {val} {row.entityId ? `(#${row.entityId.slice(-6)})` : ""}
        </Typography>
      ),
    },
    {
      id: "actorId",
      label: "Actor / User ID",
      minWidth: 180,
      format: (val) => val || "SYSTEM",
    },
    {
      id: "createdAt",
      label: "Timestamp",
      minWidth: 170,
      format: (val) => new Date(val).toLocaleString("en-IN"),
    },
    {
      id: "actions",
      label: "Snapshot",
      align: "right",
      minWidth: 120,
      format: (_, row) =>
        row.before || row.after ? (
          <Button
            size="small"
            variant="outlined"
            startIcon={<ViewIcon fontSize="small" />}
            onClick={() => setSelectedLog(row)}
          >
            View Changes
          </Button>
        ) : (
          <Typography variant="caption" color="text.secondary">
            No snapshot
          </Typography>
        ),
    },
  ];

  return (
    <DashboardLayout>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
        <PageHeader
          title="System Audit Trail"
          subtitle="Immutable, cross-cutting activity log tracking sensitive entity creations, updates, and removals."
        />

        <Grid container spacing={3}>
          <Grid item xs={12} md={4}>
            <Card variant="outlined">
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                  <AuditIcon color="primary" sx={{ fontSize: 40 }} />
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Audit Records Recorded
                    </Typography>
                    <Typography variant="h5" fontWeight={700}>
                      {total || logs.length}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 2, mb: 2 }}>
            <Typography variant="h6" fontWeight={600}>
              Security & Activity Audit Log
            </Typography>
            <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap", alignItems: "center" }}>
              <FormControl size="small" sx={{ minWidth: 170 }}>
                <InputLabel>Entity</InputLabel>
                <Select
                  value={entityFilter}
                  label="Entity"
                  onChange={(e) => {
                    setEntityFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <MenuItem value="">All Entities</MenuItem>
                  {ENTITY_OPTIONS.map((ent) => (
                    <MenuItem key={ent} value={ent}>{ent}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl size="small" sx={{ minWidth: 150 }}>
                <InputLabel>Action</InputLabel>
                <Select
                  value={actionFilter}
                  label="Action"
                  onChange={(e) => {
                    setActionFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <MenuItem value="">All Actions</MenuItem>
                  {ACTION_OPTIONS.map((act) => (
                    <MenuItem key={act} value={act}>{act}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              {(entityFilter || actionFilter) && (
                <Button
                  size="small"
                  onClick={() => {
                    setEntityFilter("");
                    setActionFilter("");
                    setPage(1);
                  }}
                >
                  Clear
                </Button>
              )}
            </Box>
          </Box>
          <Divider sx={{ mb: 2 }} />
          <DataTable
            columns={columns}
            data={logs}
            loading={isLoading}
            emptyTitle="No Audit Logs Recorded"
            emptyMessage="System activity and sensitive state changes will appear in this immutable audit log."
          />

          {totalPages > 1 && (
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mt: 2 }}>
              <Typography variant="caption" color="text.secondary">
                Page {page} of {totalPages} ({total} total events)
              </Typography>
              <Box sx={{ display: "flex", gap: 1 }}>
                <Button size="small" variant="outlined" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  Previous
                </Button>
                <Button size="small" variant="outlined" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                  Next
                </Button>
              </Box>
            </Box>
          )}
        </Paper>

        <Dialog open={Boolean(selectedLog)} onClose={() => setSelectedLog(null)} maxWidth="md" fullWidth>
          <DialogTitle sx={{ fontWeight: 700 }}>
            Audit Snapshot: {selectedLog?.entity} ({selectedLog?.action})
          </DialogTitle>
          <DialogContent dividers>
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" fontWeight={700} color="text.secondary" sx={{ mb: 1 }}>
                  Before
                </Typography>
                <Paper variant="outlined" sx={{ p: 1.5, bgcolor: "#f8fafc", overflow: "auto", maxHeight: 360 }}>
                  <pre style={{ margin: 0, fontSize: "0.75rem" }}>
                    {selectedLog?.before ? JSON.stringify(selectedLog.before, null, 2) : "N/A (Created)"}
                  </pre>
                </Paper>
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" fontWeight={700} color="text.secondary" sx={{ mb: 1 }}>
                  After
                </Typography>
                <Paper variant="outlined" sx={{ p: 1.5, bgcolor: "#f8fafc", overflow: "auto", maxHeight: 360 }}>
                  <pre style={{ margin: 0, fontSize: "0.75rem" }}>
                    {selectedLog?.after ? JSON.stringify(selectedLog.after, null, 2) : "N/A (Deleted / Snapshot omitted)"}
                  </pre>
                </Paper>
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setSelectedLog(null)}>Close</Button>
          </DialogActions>
        </Dialog>
      </Box>
    </DashboardLayout>
  );
}
