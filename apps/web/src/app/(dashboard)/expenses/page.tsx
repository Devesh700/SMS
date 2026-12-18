"use client";

import React, { useState } from "react";
import {
  Box,
  Card,
  CardContent,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  IconButton,
  Tooltip,
  Chip,
  Typography,
  MenuItem,
} from "@mui/material";
import {
  Add as AddIcon,
  Edit as EditIcon,
  CheckCircle as ApproveIcon,
  Cancel as RejectIcon,
} from "@mui/icons-material";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { DataTable, Column } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { FormField } from "@/components/ui/FormField";
import { PageHeader } from "@/components/ui/PageHeader";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { ExpenseDTO, ExpenseStatus } from "@school-erp/shared-types";

const expenseSchema = z.object({
  category: z.string().min(1, "Category is required"),
  vendor: z.string().optional(),
  description: z.string().optional(),
  invoiceNumber: z.string().optional(),
  paymentMode: z.string().optional(),
  amount: z.coerce.number().positive("Amount must be positive"),
  incurredAt: z.string().min(1, "Incurred date is required"),
});

type ExpenseFormValues = z.infer<typeof expenseSchema>;

const CATEGORY_PRESETS = [
  "Utilities",
  "Stationery & Supplies",
  "Building Maintenance",
  "Lab & IT Equipment",
  "Sports & Events",
  "Staff Refreshments",
];

const PAYMENT_MODES = ["CASH", "BANK_TRANSFER", "UPI", "CHEQUE", "CARD"];

export default function ExpensesPage() {
  const [openModal, setOpenModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseDTO | null>(null);
  const [pendingStatusChange, setPendingStatusChange] = useState<{ id: string; status: ExpenseStatus } | null>(null);
  const queryClient = useQueryClient();
  const { showSuccessToast, showErrorToast } = useToast();

  const { data: expensesRes, isLoading } = useQuery({
    queryKey: ["expenses"],
    queryFn: () => apiClient<ExpenseDTO[]>("/expenses"),
  });

  const expenses = expensesRes?.data || [];

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      category: "",
      vendor: "",
      description: "",
      invoiceNumber: "",
      paymentMode: "BANK_TRANSFER",
      amount: undefined,
      incurredAt: new Date().toISOString().split("T")[0],
    },
  });

  const handleOpenCreate = () => {
    setEditingExpense(null);
    reset({
      category: "",
      vendor: "",
      description: "",
      invoiceNumber: "",
      paymentMode: "BANK_TRANSFER",
      amount: undefined as any,
      incurredAt: new Date().toISOString().split("T")[0],
    });
    setOpenModal(true);
  };

  const handleOpenEdit = (expense: ExpenseDTO) => {
    setEditingExpense(expense);
    reset({
      category: expense.category,
      vendor: expense.vendor || "",
      description: expense.description || "",
      invoiceNumber: expense.invoiceNumber || "",
      paymentMode: expense.paymentMode || "BANK_TRANSFER",
      amount: Number(expense.amount),
      incurredAt: expense.incurredAt ? new Date(expense.incurredAt).toISOString().split("T")[0] : new Date().toISOString().split("T")[0],
    });
    setOpenModal(true);
  };

  const saveExpenseMutation = useMutation({
    mutationFn: (values: ExpenseFormValues) =>
      editingExpense
        ? apiClient(`/expenses/${editingExpense.id}`, {
            method: "PUT",
            body: JSON.stringify(values),
          })
        : apiClient("/expenses", {
            method: "POST",
            body: JSON.stringify(values),
          }),
    onSuccess: (res: any) => {
      if (!res?.success) {
        showErrorToast(res?.error, editingExpense ? "Failed to update expense voucher." : "Failed to create expense voucher.");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      setOpenModal(false);
      setEditingExpense(null);
      reset();
      showSuccessToast(editingExpense ? "Expense voucher updated successfully." : "Expense voucher recorded successfully.");
    },
    onError: (err: any) => {
      showErrorToast(err, editingExpense ? "Failed to update expense voucher." : "Failed to create expense voucher.");
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ExpenseStatus }) =>
      apiClient(`/expenses/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    onSuccess: (res: any, variables) => {
      if (!res?.success) {
        showErrorToast(res?.error, "Failed to update expense status.");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      setPendingStatusChange(null);
      showSuccessToast(`Expense voucher ${variables.status.toLowerCase()} successfully.`);
    },
    onError: (err: any) => {
      showErrorToast(err, "Failed to update expense status.");
    },
  });

  const columns: Column<ExpenseDTO>[] = [
    {
      id: "category",
      label: "Expense Category",
      minWidth: 160,
      format: (val, row) => (
        <Box>
          <Typography variant="body2" fontWeight={600}>{val}</Typography>
          {row.description && (
            <Typography variant="caption" color="text.secondary" noWrap sx={{ display: "block", maxWidth: 220 }}>
              {row.description}
            </Typography>
          )}
        </Box>
      ),
    },
    {
      id: "vendor",
      label: "Vendor / Ref",
      minWidth: 150,
      format: (val, row) => (
        <Box>
          <Typography variant="body2">{val || "-"}</Typography>
          {row.invoiceNumber && (
            <Typography variant="caption" color="text.secondary">
              Inv: {row.invoiceNumber}
            </Typography>
          )}
        </Box>
      ),
    },
    {
      id: "amount",
      label: "Amount (₹)",
      minWidth: 120,
      format: (val) => `₹${Number(val).toLocaleString("en-IN")}`,
    },
    {
      id: "paymentMode",
      label: "Mode",
      minWidth: 110,
      format: (val) => val || "-",
    },
    {
      id: "incurredAt",
      label: "Incurred Date",
      minWidth: 120,
      format: (val) => new Date(val).toLocaleDateString("en-IN"),
    },
    {
      id: "status",
      label: "Approval Status",
      minWidth: 120,
      format: (val) => <StatusBadge status={val} />,
    },
    {
      id: "actions",
      label: "Actions",
      align: "center",
      minWidth: 130,
      format: (_, row) =>
        row.status === ExpenseStatus.PENDING ? (
          <Box sx={{ display: "flex", justifyContent: "center", gap: 0.5 }}>
            <Tooltip title="Edit Pending Voucher">
              <IconButton
                size="small"
                color="primary"
                onClick={() => handleOpenEdit(row)}
              >
                <EditIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Approve Expense">
              <IconButton
                size="small"
                color="success"
                onClick={() => setPendingStatusChange({ id: row.id, status: ExpenseStatus.APPROVED })}
              >
                <ApproveIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Reject Expense">
              <IconButton
                size="small"
                color="error"
                onClick={() => setPendingStatusChange({ id: row.id, status: ExpenseStatus.REJECTED })}
              >
                <RejectIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        ) : (
          <Typography variant="caption" color="text.secondary">
            Locked ({row.status})
          </Typography>
        ),
    },
  ];

  return (
    <DashboardLayout>
      <PageHeader
        title="Expense Vouchers"
        subtitle="Log school operating expenses, attach vendor details, and manage financial approvals."
        actionText="New Expense Voucher"
        actionIcon={<AddIcon />}
        onActionClick={handleOpenCreate}
      />

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <DataTable
            columns={columns}
            data={expenses}
            loading={isLoading}
            emptyTitle="No Expense Vouchers Found"
            emptyMessage="No operational expenses have been logged yet. Click 'New Expense Voucher' to record one."
            emptyActionText="Create Expense Voucher"
            onEmptyAction={handleOpenCreate}
          />
        </CardContent>
      </Card>

      {/* Create / Edit Expense Modal */}
      <Dialog open={openModal} onClose={() => setOpenModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 600 }}>
          {editingExpense ? "Edit Pending Expense Voucher" : "Create Expense Voucher"}
        </DialogTitle>
        <Box component="form" onSubmit={handleSubmit((vals) => saveExpenseMutation.mutate(vals))}>
          <DialogContent>
            <Box sx={{ mb: 2 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ mb: 1, display: "block" }}>
                Quick Category Presets (1-Click)
              </Typography>
              <Box sx={{ display: "flex", gap: 0.75, flexWrap: "wrap" }}>
                {CATEGORY_PRESETS.map((cat) => (
                  <Chip
                    key={cat}
                    label={cat}
                    size="small"
                    variant="outlined"
                    clickable
                    onClick={() => setValue("category", cat, { shouldValidate: true })}
                    sx={{ fontSize: "0.75rem", borderRadius: 1.5 }}
                  />
                ))}
              </Box>
            </Box>
            <FormField label="Category" placeholder="e.g. Utilities" {...register("category")} errorObj={errors.category} />
            <FormField label="Vendor Name (Optional)" placeholder="e.g. State Electricity Board" {...register("vendor")} errorObj={errors.vendor} />
            <FormField label="Description / Purpose (Optional)" placeholder="e.g. Monthly power bill for Main Block" multiline rows={2} {...register("description")} errorObj={errors.description} />
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
              <FormField label="Voucher Amount (₹)" type="number" inputProps={{ step: "0.01" }} placeholder="e.g. 4500" {...register("amount")} errorObj={errors.amount} />
              <FormField label="Incurred Date" type="date" InputLabelProps={{ shrink: true }} {...register("incurredAt")} errorObj={errors.incurredAt} />
              <FormField label="Vendor Invoice / Bill No. (Optional)" placeholder="e.g. INV-2026-091" {...register("invoiceNumber")} errorObj={errors.invoiceNumber} />
              <FormField
                select
                label="Payment Mode"
                value={watch("paymentMode") || "BANK_TRANSFER"}
                onChange={(e: any) => setValue("paymentMode", e.target.value)}
                errorObj={errors.paymentMode}
              >
                {PAYMENT_MODES.map((mode) => (
                  <MenuItem key={mode} value={mode}>
                    {mode.replace("_", " ")}
                  </MenuItem>
                ))}
              </FormField>
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setOpenModal(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={isSubmitting || saveExpenseMutation.isPending}>
              {editingExpense ? "Save Changes" : "Submit Voucher"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* Financial Action Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(pendingStatusChange)}
        title={pendingStatusChange?.status === ExpenseStatus.APPROVED ? "Approve Expense Voucher" : "Reject Expense Voucher"}
        description={
          pendingStatusChange?.status === ExpenseStatus.APPROVED
            ? "Are you sure you want to approve this expense voucher? Approved vouchers are locked against edits and counted in school disbursements."
            : "Are you sure you want to reject this expense voucher? Rejected vouchers are locked and audited."
        }
        severity={pendingStatusChange?.status === ExpenseStatus.APPROVED ? "info" : "warning"}
        confirmText={pendingStatusChange?.status === ExpenseStatus.APPROVED ? "Approve Voucher" : "Reject Voucher"}
        loading={updateStatusMutation.isPending}
        onConfirm={() => {
          if (pendingStatusChange) {
            updateStatusMutation.mutate(pendingStatusChange);
          }
        }}
        onClose={() => setPendingStatusChange(null)}
      />
    </DashboardLayout>
  );
}
