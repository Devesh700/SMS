"use client";

import React, { useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Paper,
  Divider,
  Typography,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@mui/material";
import {
  PlayArrow as RunIcon,
  Receipt as PayslipIcon,
  Print as PrintIcon,
  CheckCircle as ValidIcon,
  Paid as PaidIcon,
} from "@mui/icons-material";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { DataTable, Column } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PageHeader } from "@/components/ui/PageHeader";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { PayrollDTO, PayrollStatus } from "@school-erp/shared-types";

export default function PayrollPage() {
  const currentYear = new Date().getFullYear();
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedPayslip, setSelectedPayslip] = useState<PayrollDTO | null>(null);
  const [confirmRunPayroll, setConfirmRunPayroll] = useState(false);
  const [pendingPayVoucher, setPendingPayVoucher] = useState<PayrollDTO | null>(null);

  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();

  const monthName = new Date(0, selectedMonth - 1).toLocaleString("default", { month: "long" });
  const yearOptions = Array.from(new Set([currentYear - 1, currentYear, currentYear + 1, 2025, 2026])).sort();

  const { data: payrollRes, isLoading } = useQuery({
    queryKey: ["payrolls", selectedMonth, selectedYear],
    queryFn: () => apiClient<PayrollDTO[]>(`/payroll?month=${selectedMonth}&year=${selectedYear}`),
  });

  const payrolls = payrollRes?.data || [];

  const runBatchMutation = useMutation({
    mutationFn: () =>
      apiClient("/payroll/batch", {
        method: "POST",
        body: JSON.stringify({ month: selectedMonth, year: selectedYear }),
      }),
    onSuccess: (res: any) => {
      if (!res?.success) {
        setConfirmRunPayroll(false);
        showError(res?.error, "Failed to run monthly payroll batch.");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["payrolls"] });
      setConfirmRunPayroll(false);
      showSuccess(`Successfully processed attendance-linked payroll for ${res.data?.processedCount || 0} faculty members.`);
    },
    onError: (err: any) => {
      setConfirmRunPayroll(false);
      showError(err, "Failed to run monthly payroll batch.");
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: PayrollStatus }) =>
      apiClient(`/payroll/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    onSuccess: (res: any) => {
      if (!res?.success) {
        setPendingPayVoucher(null);
        showError(res?.error, "Failed to update payroll status.");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["payrolls"] });
      setPendingPayVoucher(null);
      showSuccess("Payroll voucher marked as Paid.");
    },
    onError: (err: any) => {
      setPendingPayVoucher(null);
      showError(err, "Failed to update payroll status.");
    },
  });

  const columns: Column<PayrollDTO>[] = [
    {
      id: "voucherNumber",
      label: "Voucher / GST Inv",
      minWidth: 150,
      format: (_, row) => (
        <Box>
          <Typography variant="body2" fontWeight={700} color="#0f172a">
            {row.voucherNumber || "VOUCHER-PENDING"}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {row.gstInvoiceNumber || "GST-EXEMPT"}
          </Typography>
        </Box>
      ),
    },
    {
      id: "teacher",
      label: "Faculty Staff Member",
      minWidth: 180,
      format: (_, row) => (
        <Box>
          <Typography variant="body2" fontWeight={700} color="#0f172a">
            {row.teacher ? `${row.teacher.firstName} ${row.teacher.lastName}` : "-"}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Emp ID: {row.teacher?.employeeId || "Not Assigned"}
          </Typography>
        </Box>
      ),
    },
    {
      id: "attendance",
      label: "Attendance Days",
      minWidth: 150,
      format: (_, row) => (
        <Box sx={{ display: "flex", gap: 0.5, flexWrap: "wrap" }}>
          <Chip label={`P: ${row.presentDays ?? 26}`} size="small" color="success" variant="outlined" />
          {Number(row.unpaidAbsentDays || 0) > 0 && (
            <Chip label={`Unpaid: ${row.unpaidAbsentDays}`} size="small" color="error" variant="outlined" />
          )}
        </Box>
      ),
    },
    {
      id: "grossPay",
      label: "Gross Pay (₹)",
      minWidth: 120,
      format: (val, row) => `₹${Number(row.grossPay || row.basic).toLocaleString("en-IN")}`,
    },
    {
      id: "netPay",
      label: "Net Pay (₹)",
      minWidth: 130,
      format: (val) => (
        <Typography variant="body2" fontWeight={800} color="primary.main">
          ₹{Number(val).toLocaleString("en-IN")}
        </Typography>
      ),
    },
    {
      id: "status",
      label: "Status",
      minWidth: 110,
      format: (val) => <StatusBadge status={val} />,
    },
    {
      id: "actions",
      label: "Actions",
      align: "center",
      minWidth: 220,
      format: (_, row) => (
        <Box sx={{ display: "flex", justifyContent: "center", gap: 1 }}>
          <Button
            size="small"
            variant="outlined"
            startIcon={<PayslipIcon />}
            onClick={() => setSelectedPayslip(row)}
            sx={{ borderRadius: 1.5, fontWeight: 700, textTransform: "none" }}
          >
            View Voucher
          </Button>
          {row.status !== PayrollStatus.PAID && (
            <Button
              size="small"
              variant="contained"
              color="success"
              startIcon={<PaidIcon />}
              onClick={() => setPendingPayVoucher(row)}
              sx={{ borderRadius: 1.5, fontWeight: 700, textTransform: "none" }}
            >
              Mark Paid
            </Button>
          )}
        </Box>
      ),
    },
  ];

  return (
    <DashboardLayout>
      <PageHeader
        title="Payroll & Salary Management"
        subtitle="Attendance-linked salary calculations, statutory GST salary vouchers, and loss-of-pay deductions."
        breadcrumbs={[{ label: "Payroll" }]}
        actionLabel="Run Monthly Payroll Batch"
        actionIcon={<RunIcon />}
        onAction={() => setConfirmRunPayroll(true)}
      />

      <Card variant="outlined" sx={{ mb: 3, borderRadius: 3 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={4} md={3}>
              <FormControl fullWidth size="small">
                <InputLabel>Select Month</InputLabel>
                <Select
                  value={selectedMonth}
                  label="Select Month"
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                >
                  {Array.from({ length: 12 }, (_, i) => (
                    <MenuItem key={i + 1} value={i + 1}>
                      {new Date(0, i).toLocaleString("default", { month: "long" })}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={4} md={3}>
              <FormControl fullWidth size="small">
                <InputLabel>Select Year</InputLabel>
                <Select
                  value={selectedYear}
                  label="Select Year"
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                >
                  {yearOptions.map((y) => (
                    <MenuItem key={y} value={y}>{y}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      <DataTable
        columns={columns}
        data={payrolls}
        loading={isLoading}
        emptyTitle="No Payroll Records Generated"
        emptyMessage={`No payroll batch has been processed for ${monthName} ${selectedYear}. Click below to run attendance-linked payroll.`}
        emptyActionLabel="Run Payroll Now"
        onEmptyAction={() => setConfirmRunPayroll(true)}
      />

      {/* Batch Confirmation Dialog */}
      <ConfirmDialog
        open={confirmRunPayroll}
        title={`Run Attendance-Linked Payroll for ${monthName} ${selectedYear}`}
        description={`This will calculate salary vouchers for all active faculty based on their actual attendance records for ${monthName} ${selectedYear}. Days marked as UNPAID absence will automatically apply loss-of-pay deductions, and sequential GST vouchers will be generated.`}
        confirmText="Execute Payroll Batch"
        severity="info"
        loading={runBatchMutation.isPending}
        onConfirm={() => runBatchMutation.mutate()}
        onClose={() => setConfirmRunPayroll(false)}
      />

      {/* Mark Paid Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(pendingPayVoucher)}
        title="Confirm Salary Disbursement"
        description={
          pendingPayVoucher
            ? `Mark voucher ${pendingPayVoucher.voucherNumber || ""} for ${pendingPayVoucher.teacher?.firstName || ""} ${pendingPayVoucher.teacher?.lastName || ""} (₹${Number(pendingPayVoucher.netPay).toLocaleString("en-IN")}) as PAID? Once paid, voucher numbers and status are permanently locked.`
            : ""
        }
        confirmText="Mark as Paid"
        severity="info"
        loading={updateStatusMutation.isPending}
        onConfirm={() => {
          if (pendingPayVoucher) {
            updateStatusMutation.mutate({ id: pendingPayVoucher.id, status: PayrollStatus.PAID });
          }
        }}
        onClose={() => setPendingPayVoucher(null)}
      />

      {/* Statutory GST Salary Voucher Modal */}
      {selectedPayslip && (
        <Dialog
          open={Boolean(selectedPayslip)}
          onClose={() => setSelectedPayslip(null)}
          maxWidth="md"
          fullWidth
          PaperProps={{ sx: { borderRadius: 3 } }}
        >
          <DialogTitle sx={{ fontWeight: 800, textAlign: "center", pb: 1 }}>
            OFFICIAL SALARY PAYMENT VOUCHER & GST INVOICE
          </DialogTitle>
          <DialogContent>
            <Paper variant="outlined" sx={{ p: 4, bgcolor: "#ffffff", borderRadius: 3 }}>
              {/* Voucher Meta Header */}
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 3 }}>
                <Box>
                  <Typography variant="h6" fontWeight={800} color="#0f172a">
                    {selectedPayslip.teacher?.firstName} {selectedPayslip.teacher?.lastName}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Emp ID: <strong>{selectedPayslip.teacher?.employeeId || "Not Assigned"}</strong> • Dept:{" "}
                    <strong>{selectedPayslip.teacher?.department || "Unassigned"}</strong>
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {selectedPayslip.teacher?.bankName
                      ? `Bank: ${selectedPayslip.teacher.bankName} (A/C: ${selectedPayslip.teacher.bankAccountNo || "N/A"})`
                      : "Bank details not provided"}
                  </Typography>
                </Box>
                <Box sx={{ textAlign: "right" }}>
                  <Typography variant="subtitle2" fontWeight={800} color="primary.main">
                    VOUCHER NO: {selectedPayslip.voucherNumber || "VR-PENDING"}
                  </Typography>
                  <Typography variant="caption" display="block" color="text.secondary">
                    GST INVOICE: {selectedPayslip.gstInvoiceNumber || "GST-EXEMPT"}
                  </Typography>
                  <Typography variant="caption" display="block" color="text.secondary">
                    Period: {selectedPayslip.month}/{selectedPayslip.year}
                  </Typography>
                </Box>
              </Box>

              {/* Attendance Breakdown Bar */}
              <Paper variant="outlined" sx={{ p: 2, bgcolor: "#f8fafc", borderRadius: 2, mb: 3 }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" sx={{ mb: 1 }}>
                  MONTHLY ATTENDANCE AUDIT RECORD
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={3}>
                    <Typography variant="caption" color="text.secondary">Working Days</Typography>
                    <Typography variant="body1" fontWeight={700}>{selectedPayslip.totalWorkingDays ?? 26} Days</Typography>
                  </Grid>
                  <Grid item xs={3}>
                    <Typography variant="caption" color="success.main">Present Days</Typography>
                    <Typography variant="body1" fontWeight={700} color="success.main">{selectedPayslip.presentDays ?? 26} Days</Typography>
                  </Grid>
                  <Grid item xs={3}>
                    <Typography variant="caption" color="info.main">Paid Leaves</Typography>
                    <Typography variant="body1" fontWeight={700} color="info.main">{selectedPayslip.paidLeaveDays ?? 0} Days</Typography>
                  </Grid>
                  <Grid item xs={3}>
                    <Typography variant="caption" color="error.main">Unpaid / LOP</Typography>
                    <Typography variant="body1" fontWeight={700} color="error.main">{selectedPayslip.unpaidAbsentDays ?? 0} Days</Typography>
                  </Grid>
                </Grid>
              </Paper>

              {/* Earnings & Deductions Breakdown Grid */}
              <Grid container spacing={3} sx={{ mb: 3 }}>
                {/* Earnings */}
                <Grid item xs={12} sm={6}>
                  <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                    <Typography variant="subtitle2" fontWeight={800} color="success.main" sx={{ mb: 1 }}>
                      EARNINGS & ALLOWANCES
                    </Typography>
                    <Box sx={{ display: "flex", justifyContent: "space-between", py: 0.5 }}>
                      <Typography variant="body2">Basic Salary</Typography>
                      <Typography variant="body2" fontWeight={700}>₹{Number(selectedPayslip.basic).toLocaleString("en-IN")}</Typography>
                    </Box>
                    {Object.entries(selectedPayslip.allowances || {}).map(([key, val]) => (
                      <Box key={key} sx={{ display: "flex", justifyContent: "space-between", py: 0.5 }}>
                        <Typography variant="body2">{key}</Typography>
                        <Typography variant="body2" fontWeight={700}>₹{Number(val).toLocaleString("en-IN")}</Typography>
                      </Box>
                    ))}
                    <Divider sx={{ my: 1 }} />
                    <Box sx={{ display: "flex", justifyContent: "space-between", py: 0.5 }}>
                      <Typography variant="subtitle2" fontWeight={800}>Gross Earnings</Typography>
                      <Typography variant="subtitle2" fontWeight={800} color="success.main">
                        ₹{Number(selectedPayslip.grossPay || selectedPayslip.basic).toLocaleString("en-IN")}
                      </Typography>
                    </Box>
                  </Paper>
                </Grid>

                {/* Deductions */}
                <Grid item xs={12} sm={6}>
                  <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                    <Typography variant="subtitle2" fontWeight={800} color="error.main" sx={{ mb: 1 }}>
                      STATUTORY DEDUCTIONS
                    </Typography>
                    {Object.entries(selectedPayslip.deductions || {}).map(([key, val]) => (
                      <Box key={key} sx={{ display: "flex", justifyContent: "space-between", py: 0.5 }}>
                        <Typography variant="body2">{key}</Typography>
                        <Typography variant="body2" fontWeight={700} color="error.main">
                          -₹{Number(val).toLocaleString("en-IN")}
                        </Typography>
                      </Box>
                    ))}
                    <Divider sx={{ my: 1 }} />
                    <Box sx={{ display: "flex", justifyContent: "space-between", py: 0.5 }}>
                      <Typography variant="subtitle2" fontWeight={800}>Total Deductions</Typography>
                      <Typography variant="subtitle2" fontWeight={800} color="error.main">
                        -₹{Object.values(selectedPayslip.deductions || {}).reduce((a, b) => a + Number(b), 0).toLocaleString("en-IN")}
                      </Typography>
                    </Box>
                  </Paper>
                </Grid>
              </Grid>

              {/* Net Pay Banner */}
              <Paper
                elevation={0}
                sx={{
                  p: 2.5,
                  bgcolor: "#eef2ff",
                  border: "1px solid #c7d2fe",
                  borderRadius: 2,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <Box>
                  <Typography variant="caption" color="primary.main" fontWeight={700}>
                    NET SALARY PAYABLE
                  </Typography>
                  <Typography variant="h5" fontWeight={800} color="#312e81">
                    ₹{Number(selectedPayslip.netPay).toLocaleString("en-IN")}
                  </Typography>
                </Box>
                <Chip
                  icon={<ValidIcon />}
                  label={`${selectedPayslip.status} • VOUCHERED`}
                  color={selectedPayslip.status === PayrollStatus.PAID ? "success" : "info"}
                  sx={{ fontWeight: 700 }}
                />
              </Paper>
            </Paper>
          </DialogContent>
          <DialogActions sx={{ justifyContent: "space-between", px: 4, pb: 3 }}>
            <Button variant="outlined" startIcon={<PrintIcon />} onClick={() => window.print()}>
              Print Voucher
            </Button>
            <Button variant="contained" onClick={() => setSelectedPayslip(null)} sx={{ borderRadius: 2, px: 3 }}>
              Close
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </DashboardLayout>
  );
}
