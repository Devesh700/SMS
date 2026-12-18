"use client";

import React, { useState } from "react";
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  Grid,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Tabs,
  Tab,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Paper,
  Divider,
  Chip,
  FormControlLabel,
  Switch,
  Tooltip,
  IconButton,
} from "@mui/material";
import {
  Add as AddIcon,
  Search as SearchIcon,
  Receipt as ReceiptIcon,
  Payment as PaymentIcon,
  Category as HeadIcon,
  AccountBalance as StructureIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  LocalOffer as DiscountIcon,
  Cancel as CancelIcon,
  Print as PrintIcon,
} from "@mui/icons-material";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable, Column } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { FormField } from "@/components/ui/FormField";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import {
  FeeStructureDTO,
  FeeMode,
  FeeDuesSummaryDTO,
  AcademicYearDTO,
  ClassSectionDTO,
  StudentDTO,
  FeeHeadDTO,
  ReceiptDTO,
  StudentFeeDiscountDTO,
} from "@school-erp/shared-types";

const collectSchema = z.object({
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  mode: z.nativeEnum(FeeMode),
  feeHead: z.string().optional(),
});

type CollectFormValues = z.infer<typeof collectSchema>;

export default function FeesPage() {
  const { showSuccess, showError } = useToast();
  const [activeTab, setActiveTab] = useState(0);
  const [studentSearch, setStudentSearch] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  // Modals
  const [openHeadModal, setOpenHeadModal] = useState(false);
  const [editingHead, setEditingHead] = useState<FeeHeadDTO | null>(null);
  const [openStructureModal, setOpenStructureModal] = useState(false);
  const [editingStructure, setEditingStructure] = useState<FeeStructureDTO | null>(null);
  const [deletingStructure, setDeletingStructure] = useState<FeeStructureDTO | null>(null);
  const [openCollectModal, setOpenCollectModal] = useState(false);
  const [openDiscountModal, setOpenDiscountModal] = useState(false);
  const [cancellingReceipt, setCancellingReceipt] = useState<ReceiptDTO | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [receiptData, setReceiptData] = useState<any | null>(null);

  // Controlled Fee Head Form State
  const [fhName, setFhName] = useState("");
  const [fhCode, setFhCode] = useState("");
  const [fhCategory, setFhCategory] = useState("ACADEMIC");
  const [fhFrequency, setFhFrequency] = useState("ANNUAL");
  const [fhTaxable, setFhTaxable] = useState(false);
  const [fhGstRate, setFhGstRate] = useState<number>(0);
  const [fhRefundable, setFhRefundable] = useState(false);
  const [fhLedgerCode, setFhLedgerCode] = useState("");
  const [fhLateFine, setFhLateFine] = useState<number>(0);
  const [fhDesc, setFhDesc] = useState("");
  const [fhActive, setFhActive] = useState(true);

  // Controlled Fee Structure Form State
  const [stFeeHead, setStFeeHead] = useState("");
  const [stAmount, setStAmount] = useState<number>(0);
  const [stClassSectionId, setStClassSectionId] = useState("");
  const [stAcademicYearId, setStAcademicYearId] = useState("");

  // Controlled Discount Form State
  const [discFeeHead, setDiscFeeHead] = useState("Tuition Fee");
  const [discType, setDiscType] = useState<"FLAT" | "PERCENTAGE">("FLAT");
  const [discValue, setDiscValue] = useState<number>(0);
  const [discReason, setDiscReason] = useState("");

  const queryClient = useQueryClient();

  const { data: yearsRes } = useQuery({
    queryKey: ["academic-years"],
    queryFn: () => apiClient<AcademicYearDTO[]>("/config/academic-years"),
  });

  const { data: classSecRes } = useQuery({
    queryKey: ["class-sections"],
    queryFn: () => apiClient<ClassSectionDTO[]>("/config/class-sections"),
  });

  const { data: headsRes, isLoading: loadingHeads } = useQuery({
    queryKey: ["fee-heads"],
    queryFn: () => apiClient<FeeHeadDTO[]>("/fees/heads"),
  });

  const { data: structuresRes, isLoading: loadingStructures } = useQuery({
    queryKey: ["fee-structures"],
    queryFn: () => apiClient<FeeStructureDTO[]>("/fees/structures"),
  });

  const { data: studentsRes } = useQuery({
    queryKey: ["students-search", studentSearch],
    queryFn: () => apiClient<StudentDTO[]>(`/students?search=${encodeURIComponent(studentSearch)}`),
    enabled: studentSearch.length >= 2,
  });

  const { data: duesRes } = useQuery({
    queryKey: ["fee-dues", selectedStudentId],
    queryFn: () => apiClient<FeeDuesSummaryDTO>(`/fees/dues/${selectedStudentId}`),
    enabled: Boolean(selectedStudentId),
  });

  const { data: receiptsRes } = useQuery({
    queryKey: ["fee-receipts", selectedStudentId],
    queryFn: () => apiClient<ReceiptDTO[]>(`/fees/receipts/${selectedStudentId}`),
    enabled: Boolean(selectedStudentId),
  });

  const { data: discountsRes } = useQuery({
    queryKey: ["fee-discounts", selectedStudentId],
    queryFn: () => apiClient<StudentFeeDiscountDTO[]>(`/fees/discounts/${selectedStudentId}`),
    enabled: Boolean(selectedStudentId),
  });

  const academicYears = yearsRes?.data || [];
  const classSections = classSecRes?.data || [];
  const feeHeads = headsRes?.data || [];
  const structures = structuresRes?.data || [];
  const searchedStudents = studentsRes?.data || [];
  const duesSummary = duesRes?.data;
  const receipts = receiptsRes?.data || [];
  const discounts = discountsRes?.data || [];

  const {
    register: regCollect,
    handleSubmit: handleCollectSubmit,
    reset: resetCollect,
    formState: { errors: collectErrors, isSubmitting: collectSubmitting },
  } = useForm<CollectFormValues>({
    resolver: zodResolver(collectSchema),
    defaultValues: {
      mode: FeeMode.CASH,
    },
  });

  // Open helpers
  const openAddHead = () => {
    setEditingHead(null);
    setFhName("");
    setFhCode("");
    setFhCategory("ACADEMIC");
    setFhFrequency("ANNUAL");
    setFhTaxable(false);
    setFhGstRate(0);
    setFhRefundable(false);
    setFhLedgerCode("");
    setFhLateFine(0);
    setFhDesc("");
    setFhActive(true);
    setOpenHeadModal(true);
  };

  const openEditHead = (fh: FeeHeadDTO) => {
    setEditingHead(fh);
    setFhName(fh.name || "");
    setFhCode(fh.code || "");
    setFhCategory(fh.category || "ACADEMIC");
    setFhFrequency(fh.frequency || "ANNUAL");
    setFhTaxable(Boolean(fh.taxable));
    setFhGstRate(Number(fh.gstRate || 0));
    setFhRefundable(Boolean(fh.isRefundable));
    setFhLedgerCode(fh.ledgerAccountCode || "");
    setFhLateFine(Number(fh.lateFinePerDay || 0));
    setFhDesc(fh.description || "");
    setFhActive(fh.isActive !== false);
    setOpenHeadModal(true);
  };

  const openAddStructure = () => {
    const defaultYear = academicYears.find((y) => y.isCurrent) || academicYears[0];
    setEditingStructure(null);
    setStFeeHead(feeHeads[0]?.name || "Tuition Fee");
    setStAmount(0);
    setStClassSectionId("");
    setStAcademicYearId(defaultYear?.id || "");
    setOpenStructureModal(true);
  };

  const openEditStructure = (st: FeeStructureDTO) => {
    setEditingStructure(st);
    setStFeeHead(st.feeHead || "");
    setStAmount(Number(st.amount || 0));
    setStClassSectionId(st.classSectionId || "");
    setStAcademicYearId(st.academicYearId || "");
    setOpenStructureModal(true);
  };

  // Mutations
  const saveHeadMutation = useMutation({
    mutationFn: () => {
      const basePayload = {
        name: fhName,
        category: fhCategory,
        frequency: fhFrequency,
        taxable: fhTaxable || Number(fhGstRate) > 0,
        gstRate: Number(fhGstRate) || 0,
        isRefundable: fhRefundable,
        ledgerAccountCode: fhLedgerCode || null,
        lateFinePerDay: Number(fhLateFine) || 0,
        description: fhDesc || null,
        isActive: fhActive,
      };
      if (editingHead) {
        return apiClient(`/fees/heads/${editingHead.id}`, {
          method: "PUT",
          body: JSON.stringify(basePayload),
        });
      }
      return apiClient("/fees/heads", {
        method: "POST",
        body: JSON.stringify({ ...basePayload, code: fhCode }),
      });
    },
    onSuccess: (res) => {
      if (!res.success) {
        showError(res.error, "Failed to save fee head");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["fee-heads"] });
      showSuccess(editingHead ? "Fee head updated successfully." : "Fee head created successfully.");
      setOpenHeadModal(false);
    },
    onError: (err) => showError(err, "Failed to save fee head"),
  });

  const toggleHeadActiveMutation = useMutation({
    mutationFn: (fh: FeeHeadDTO) =>
      apiClient(`/fees/heads/${fh.id}`, {
        method: "PUT",
        body: JSON.stringify({ isActive: !fh.isActive }),
      }),
    onSuccess: (res) => {
      if (!res.success) {
        showError(res.error, "Failed to update fee head status");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["fee-heads"] });
      showSuccess("Fee head status updated.");
    },
    onError: (err) => showError(err, "Failed to update fee head status"),
  });

  const saveStructureMutation = useMutation({
    mutationFn: () => {
      const cs = classSections.find((c) => c.id === stClassSectionId);
      const payload = {
        feeHead: stFeeHead,
        amount: Number(stAmount),
        academicYearId: stAcademicYearId,
        classSectionId: stClassSectionId || null,
        classId: cs ? cs.className : null,
      };
      return apiClient(editingStructure ? `/fees/structures/${editingStructure.id}` : "/fees/structures", {
        method: editingStructure ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
    },
    onSuccess: (res) => {
      if (!res.success) {
        showError(res.error, "Failed to save fee structure");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["fee-structures"] });
      showSuccess(editingStructure ? "Fee structure updated." : "Fee structure saved successfully.");
      setOpenStructureModal(false);
    },
    onError: (err) => showError(err, "Failed to save fee structure"),
  });

  const deleteStructureMutation = useMutation({
    mutationFn: (id: string) =>
      apiClient(`/fees/structures/${id}`, {
        method: "DELETE",
      }),
    onSuccess: (res) => {
      if (!res.success) {
        showError(res.error, "Failed to delete fee structure");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["fee-structures"] });
      setDeletingStructure(null);
      showSuccess("Fee structure removed.");
    },
    onError: (err) => showError(err, "Failed to delete fee structure"),
  });

  const collectFeeMutation = useMutation({
    mutationFn: (values: CollectFormValues) =>
      apiClient<any>("/fees/collect", {
        method: "POST",
        body: JSON.stringify({
          studentId: selectedStudentId,
          amount: Number(values.amount),
          mode: values.mode,
          feeHead: values.feeHead || undefined,
        }),
      }),
    onSuccess: (res, variables) => {
      if (!res.success || !res.data) {
        showError(res.error, "Payment collection failed");
        return;
      }
      setReceiptData(res.data);
      queryClient.invalidateQueries({ queryKey: ["fee-dues", selectedStudentId] });
      queryClient.invalidateQueries({ queryKey: ["fee-receipts", selectedStudentId] });
      queryClient.invalidateQueries({ queryKey: ["student-history", selectedStudentId] });
      showSuccess(`Payment of ₹${variables.amount} collected successfully! Receipt ${res.data.receiptNo} generated.`);
      setOpenCollectModal(false);
      resetCollect();
    },
    onError: (err) => showError(err, "Payment collection failed"),
  });

  const createDiscountMutation = useMutation({
    mutationFn: () =>
      apiClient("/fees/discounts", {
        method: "POST",
        body: JSON.stringify({
          studentId: selectedStudentId,
          feeHead: discFeeHead,
          discountType: discType,
          value: Number(discValue),
          reason: discReason || undefined,
        }),
      }),
    onSuccess: (res) => {
      if (!res.success) {
        showError(res.error, "Failed to apply discount");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["fee-dues", selectedStudentId] });
      queryClient.invalidateQueries({ queryKey: ["fee-discounts", selectedStudentId] });
      queryClient.invalidateQueries({ queryKey: ["student-history", selectedStudentId] });
      setOpenDiscountModal(false);
      setDiscValue(0);
      setDiscReason("");
      showSuccess("Discount / waiver applied to student ledger.");
    },
    onError: (err) => showError(err, "Failed to apply discount"),
  });

  const cancelReceiptMutation = useMutation({
    mutationFn: ({ id, cancelledReason }: { id: string; cancelledReason: string }) =>
      apiClient(`/fees/receipts/${id}/cancel`, {
        method: "PATCH",
        body: JSON.stringify({ cancelledReason }),
      }),
    onSuccess: (res) => {
      if (!res.success) {
        showError(res.error, "Failed to cancel receipt");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["fee-receipts", selectedStudentId] });
      setCancellingReceipt(null);
      setCancelReason("");
      showSuccess("Receipt marked as CANCELLED (invoice number preserved in audit trail).");
    },
    onError: (err) => showError(err, "Failed to cancel receipt"),
  });

  const headColumns: Column<FeeHeadDTO>[] = [
    { id: "code", label: "Head Code", minWidth: 120, format: (val) => <Chip label={val} size="small" sx={{ fontWeight: 700 }} /> },
    { id: "name", label: "Fee Head Name", minWidth: 180, format: (val) => <Typography variant="body2" fontWeight={700}>{val}</Typography> },
    { id: "category", label: "Category", minWidth: 120, format: (val) => <Chip label={val} color="info" size="small" variant="outlined" /> },
    { id: "frequency", label: "Frequency", minWidth: 110 },
    {
      id: "taxable",
      label: "Taxability",
      minWidth: 120,
      format: (val, row) => (val ? `GST @ ${row.gstRate || 0}%` : "Exempt"),
    },
    {
      id: "isActive",
      label: "Status",
      minWidth: 100,
      format: (val) => <StatusBadge status={val === false ? "INACTIVE" : "ACTIVE"} />,
    },
    {
      id: "actions",
      label: "Actions",
      align: "right",
      minWidth: 160,
      format: (_, row) => (
        <Box sx={{ display: "flex", gap: 0.5, justifyContent: "flex-end" }}>
          <Button size="small" variant="outlined" startIcon={<EditIcon />} onClick={() => openEditHead(row)}>
            Edit
          </Button>
          <Button
            size="small"
            variant="text"
            color={row.isActive === false ? "success" : "warning"}
            onClick={() => toggleHeadActiveMutation.mutate(row)}
          >
            {row.isActive === false ? "Activate" : "Deactivate"}
          </Button>
        </Box>
      ),
    },
  ];

  const structureColumns: Column<FeeStructureDTO>[] = [
    { id: "feeHead", label: "Fee Head", minWidth: 180, format: (val) => <Typography variant="body2" fontWeight={700}>{val}</Typography> },
    {
      id: "amount",
      label: "Amount (₹)",
      minWidth: 130,
      format: (val) => `₹${Number(val).toLocaleString()}`,
    },
    {
      id: "classId",
      label: "Class / Target",
      minWidth: 150,
      format: (val, row: any) =>
        row.classSection ? `${row.classSection.className} - ${row.classSection.section}` : val || "All Classes",
    },
    {
      id: "academicYear",
      label: "Academic Year",
      minWidth: 140,
      format: (_, row) => row.academicYear?.label || "-",
    },
    {
      id: "actions",
      label: "Actions",
      align: "right",
      minWidth: 130,
      format: (_, row) => (
        <Box sx={{ display: "flex", gap: 0.5, justifyContent: "flex-end" }}>
          <Tooltip title="Edit Fee Structure">
            <IconButton size="small" color="primary" onClick={() => openEditStructure(row)}>
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete Fee Structure">
            <IconButton size="small" color="error" onClick={() => setDeletingStructure(row)}>
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ];

  const receiptColumns: Column<ReceiptDTO>[] = [
    { id: "invoiceNumber", label: "Invoice No", minWidth: 140, format: (val) => <Chip label={val} size="small" sx={{ fontWeight: 700 }} /> },
    {
      id: "issuedAt",
      label: "Issued Date",
      minWidth: 120,
      format: (val) => new Date(val).toLocaleDateString(),
    },
    {
      id: "grandTotal",
      label: "Total (₹)",
      minWidth: 110,
      format: (val) => <Typography fontWeight={700}>₹{Number(val).toLocaleString()}</Typography>,
    },
    { id: "mode", label: "Mode", minWidth: 90 },
    { id: "status", label: "Status", minWidth: 100, format: (val) => <StatusBadge status={val} /> },
    {
      id: "actions",
      label: "Actions",
      align: "right",
      minWidth: 150,
      format: (_, row) => (
        <Box sx={{ display: "flex", gap: 0.5, justifyContent: "flex-end" }}>
          <Tooltip title="Print Receipt">
            <IconButton
              size="small"
              color="primary"
              onClick={() => {
                setReceiptData({
                  receiptNo: row.invoiceNumber,
                  transaction: { amount: row.grandTotal },
                  balanceDue: duesSummary?.balanceDue ?? 0,
                  receipt: row,
                });
              }}
            >
              <PrintIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          {row.status !== "CANCELLED" && (
            <Tooltip title="Cancel Receipt">
              <IconButton size="small" color="error" onClick={() => setCancellingReceipt(row)}>
                <CancelIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      ),
    },
  ];

  return (
    <DashboardLayout>
      <PageHeader
        title="Fees & Billing Management"
        subtitle="Dynamic fee catalog, class fee structure builder, student dues, discounts, and GST receipts."
        breadcrumbs={[{ label: "Fees & Billing" }]}
        actionLabel={activeTab === 2 ? "New Fee Head" : activeTab === 1 ? "Add Structure Item" : undefined}
        actionIcon={activeTab === 0 ? undefined : <AddIcon />}
        onAction={
          activeTab === 2 ? openAddHead : activeTab === 1 ? openAddStructure : undefined
        }
      />

      <Card variant="outlined" sx={{ mb: 3, borderRadius: 3 }}>
        <Tabs
          value={activeTab}
          onChange={(_, val) => setActiveTab(val)}
          sx={{ px: 2, borderBottom: 1, borderColor: "divider" }}
        >
          <Tab icon={<PaymentIcon fontSize="small" />} iconPosition="start" label="Fee Collection, Discounts & Receipts" />
          <Tab icon={<StructureIcon fontSize="small" />} iconPosition="start" label="Class Fee Structure Builder" />
          <Tab icon={<HeadIcon fontSize="small" />} iconPosition="start" label="Fee Head Master Catalog" />
        </Tabs>
        <CardContent sx={{ p: 3 }}>
          {/* TAB 0: Fee Collection & Dues */}
          {activeTab === 0 && (
            <Grid container spacing={3}>
              <Grid item xs={12} md={4}>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 2, color: "#0f172a" }}>
                  Student Directory Search
                </Typography>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Type student name or admission no..."
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  InputProps={{
                    startAdornment: <SearchIcon sx={{ color: "text.secondary", mr: 1 }} />,
                  }}
                  sx={{ mb: 2 }}
                />

                <Paper variant="outlined" sx={{ maxHeight: 380, overflow: "auto", borderRadius: 2 }}>
                  {searchedStudents.length === 0 ? (
                    <Box sx={{ p: 3, textAlign: "center", color: "#64748b" }}>
                      <Typography variant="body2">
                        {studentSearch.length < 2
                          ? "Type at least 2 characters to search students."
                          : "No student records found."}
                      </Typography>
                    </Box>
                  ) : (
                    searchedStudents.map((stud) => (
                      <Box
                        key={stud.id}
                        onClick={() => setSelectedStudentId(stud.id)}
                        sx={{
                          p: 2,
                          cursor: "pointer",
                          borderBottom: "1px solid #f1f5f9",
                          bgcolor: selectedStudentId === stud.id ? "#e0e7ff" : "transparent",
                          "&:hover": { bgcolor: "#f8fafc" },
                        }}
                      >
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "#0f172a" }}>
                          {stud.firstName} {stud.lastName}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Adm No: {stud.admissionNo} • Class: {stud.classSection ? `${stud.classSection.className} - ${stud.classSection.section}` : stud.classId || "General"}
                        </Typography>
                      </Box>
                    ))
                  )}
                </Paper>
              </Grid>

              <Grid item xs={12} md={8}>
                {selectedStudentId && duesSummary ? (
                  <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
                    <Card variant="outlined" sx={{ p: 3, bgcolor: "#fafafa", borderRadius: 3 }}>
                      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
                        <Typography variant="h6" sx={{ fontWeight: 700, color: "#0f172a" }}>
                          Dues & Payment Summary
                        </Typography>
                        <StatusBadge status={duesSummary.status} />
                      </Box>
                      <Grid container spacing={2} sx={{ mb: 3 }}>
                        <Grid item xs={6} sm={3}>
                          <Paper sx={{ p: 2, textAlign: "center", borderRadius: 2 }}>
                            <Typography variant="caption" color="text.secondary">Total Charges</Typography>
                            <Typography variant="h6" sx={{ fontWeight: 800 }}>
                              ₹{duesSummary.totalStructureAmount.toLocaleString()}
                            </Typography>
                          </Paper>
                        </Grid>
                        <Grid item xs={6} sm={3}>
                          <Paper sx={{ p: 2, textAlign: "center", bgcolor: "#ecfdf5", borderRadius: 2 }}>
                            <Typography variant="caption" color="text.secondary">Total Paid</Typography>
                            <Typography variant="h6" color="success.main" sx={{ fontWeight: 800 }}>
                              ₹{duesSummary.totalPaidAmount.toLocaleString()}
                            </Typography>
                          </Paper>
                        </Grid>
                        <Grid item xs={6} sm={3}>
                          <Paper sx={{ p: 2, textAlign: "center", bgcolor: "#eff6ff", borderRadius: 2 }}>
                            <Typography variant="caption" color="text.secondary">Discounts</Typography>
                            <Typography variant="h6" color="primary.main" sx={{ fontWeight: 800 }}>
                              ₹{Number((duesSummary as any).discountsWaivers || 0).toLocaleString()}
                            </Typography>
                          </Paper>
                        </Grid>
                        <Grid item xs={6} sm={3}>
                          <Paper sx={{ p: 2, textAlign: "center", bgcolor: "#fef2f2", borderRadius: 2 }}>
                            <Typography variant="caption" color="text.secondary">Balance Due</Typography>
                            <Typography variant="h6" color="error.main" sx={{ fontWeight: 800 }}>
                              ₹{duesSummary.balanceDue.toLocaleString()}
                            </Typography>
                          </Paper>
                        </Grid>
                      </Grid>

                      <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
                        <Button
                          variant="contained"
                          startIcon={<PaymentIcon />}
                          onClick={() => setOpenCollectModal(true)}
                          disabled={duesSummary.balanceDue === 0}
                          sx={{
                            flex: 1,
                            background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                            borderRadius: 2,
                            py: 1.2,
                            fontWeight: 700,
                          }}
                        >
                          Collect Payment & Issue Receipt
                        </Button>
                        <Button
                          variant="outlined"
                          startIcon={<DiscountIcon />}
                          onClick={() => setOpenDiscountModal(true)}
                          sx={{ borderRadius: 2, fontWeight: 700 }}
                        >
                          Apply Discount / Waiver
                        </Button>
                      </Box>
                    </Card>

                    {/* Issued Receipts History */}
                    <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3 }}>
                      <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                        Issued Receipts & Invoices ({receipts.length})
                      </Typography>
                      <DataTable
                        columns={receiptColumns}
                        data={receipts}
                        emptyTitle="No Receipts Issued"
                        emptyMessage="No fee receipts have been generated for this student yet."
                      />
                    </Paper>

                    {/* Discounts Applied */}
                    {discounts.length > 0 && (
                      <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3 }}>
                        <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                          Applied Discounts & Concessions ({discounts.length})
                        </Typography>
                        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                          {discounts.map((d) => (
                            <Chip
                              key={d.id}
                              label={`${d.feeHead}: ${d.discountType === "PERCENTAGE" ? `${d.value}%` : `₹${d.value}`} (${d.reason || "Concession"})`}
                              color="primary"
                              variant="outlined"
                              size="small"
                            />
                          ))}
                        </Box>
                      </Paper>
                    )}
                  </Box>
                ) : (
                  <EmptyState
                    title="Select a Student to View Fee Dues"
                    description="Search for a student profile using the search field on the left to inspect payment dues, apply discounts, view receipts, and collect fees."
                  />
                )}
              </Grid>
            </Grid>
          )}

          {/* TAB 1: Class Fee Structure Builder */}
          {activeTab === 1 && (
            <Box>
              <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
                Active Class Fee Structure Schedule
              </Typography>
              <DataTable
                columns={structureColumns}
                data={structures}
                loading={loadingStructures}
                emptyTitle="No Fee Structures Defined"
                emptyMessage="No fee structures configured for classes. Click 'Add Structure Item' to add your first class fee schedule item."
                emptyActionLabel="Add Fee Structure"
                onEmptyAction={openAddStructure}
              />
            </Box>
          )}

          {/* TAB 2: Fee Head Master Catalog */}
          {activeTab === 2 && (
            <Box>
              <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
                Master Fee Head Catalog & Taxability Rules
              </Typography>
              <DataTable
                columns={headColumns}
                data={feeHeads}
                loading={loadingHeads}
                emptyTitle="No Master Fee Heads Found"
                emptyMessage="No master fee categories configured. Click 'New Fee Head' to create fee heads like Tuition, Bus, Lab, Exam, or Caution Deposit."
                emptyActionLabel="Add Master Fee Head"
                onEmptyAction={openAddHead}
              />
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Collect Fee Modal */}
      <Dialog
        open={openCollectModal}
        onClose={() => setOpenCollectModal(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 700 }}>Collect Fee Payment</DialogTitle>
        <Box component="form" onSubmit={handleCollectSubmit((vals) => collectFeeMutation.mutate(vals))}>
          <DialogContent>
            {duesSummary && duesSummary.balanceDue > 0 && (
              <Box sx={{ mb: 2 }}>
                <Chip
                  label={`1-Click: Pay Full Due Balance (₹${duesSummary.balanceDue})`}
                  color="warning"
                  variant="outlined"
                  clickable
                  onClick={() => resetCollect({ amount: duesSummary.balanceDue, mode: FeeMode.CASH })}
                  sx={{ fontWeight: 700, width: "100%", py: 2, borderRadius: 2 }}
                />
              </Box>
            )}

            <FormField
              label="Payment Amount (₹)"
              placeholder="e.g. 5000"
              {...regCollect("amount")}
              errorObj={collectErrors.amount}
            />

            <FormControl fullWidth size="small" sx={{ mb: 2 }}>
              <InputLabel>Applicable Fee Head (Optional)</InputLabel>
              <Select defaultValue="" label="Applicable Fee Head (Optional)" {...regCollect("feeHead")}>
                <MenuItem value="">General Tuition / Total Dues</MenuItem>
                {feeHeads.map((fh) => (
                  <MenuItem key={fh.id} value={fh.name}>
                    {fh.name} ({fh.code})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth size="small" sx={{ mb: 2 }}>
              <InputLabel>Payment Mode</InputLabel>
              <Select defaultValue={FeeMode.CASH} label="Payment Mode" {...regCollect("mode")}>
                <MenuItem value={FeeMode.CASH}>Cash</MenuItem>
                <MenuItem value={FeeMode.CHEQUE}>Cheque</MenuItem>
                <MenuItem value={FeeMode.ONLINE}>Online Bank Transfer / UPI</MenuItem>
              </Select>
            </FormControl>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setOpenCollectModal(false)} variant="outlined">
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={collectSubmitting || collectFeeMutation.isPending}
              sx={{ borderRadius: 2, px: 3 }}
            >
              {collectSubmitting || collectFeeMutation.isPending ? "Processing..." : "Issue Receipt"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* Apply Discount / Waiver Modal */}
      <Dialog open={openDiscountModal} onClose={() => setOpenDiscountModal(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Apply Student Fee Discount / Waiver</DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 2 }}>
          <FormControl fullWidth size="small">
            <InputLabel>Fee Head</InputLabel>
            <Select value={discFeeHead} label="Fee Head" onChange={(e) => setDiscFeeHead(e.target.value)}>
              <MenuItem value="Tuition Fee">Tuition Fee</MenuItem>
              {feeHeads.map((fh) => (
                <MenuItem key={fh.id} value={fh.name}>
                  {fh.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl fullWidth size="small">
            <InputLabel>Discount Type</InputLabel>
            <Select value={discType} label="Discount Type" onChange={(e) => setDiscType(e.target.value as any)}>
              <MenuItem value="FLAT">Flat Amount (₹)</MenuItem>
              <MenuItem value="PERCENTAGE">Percentage (%)</MenuItem>
            </Select>
          </FormControl>
          <TextField
            label={discType === "PERCENTAGE" ? "Percentage (%)" : "Amount (₹)"}
            type="number"
            size="small"
            fullWidth
            value={discValue}
            onChange={(e) => setDiscValue(Number(e.target.value))}
          />
          <TextField
            label="Reason / Approval Notes"
            size="small"
            fullWidth
            placeholder="e.g. Merit Scholarship / Sibling Concession"
            value={discReason}
            onChange={(e) => setDiscReason(e.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setOpenDiscountModal(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!discFeeHead || discValue <= 0 || createDiscountMutation.isPending}
            onClick={() => createDiscountMutation.mutate()}
          >
            Apply Discount
          </Button>
        </DialogActions>
      </Dialog>

      {/* Cancel Receipt Modal */}
      <Dialog open={Boolean(cancellingReceipt)} onClose={() => setCancellingReceipt(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>
          Cancel Receipt ({cancellingReceipt?.invoiceNumber})
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Invoice number <strong>{cancellingReceipt?.invoiceNumber}</strong> remains permanently recorded in the audit trail. Provide a reason for cancellation:
          </Typography>
          <TextField
            label="Cancellation Reason *"
            fullWidth
            size="small"
            multiline
            rows={2}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setCancellingReceipt(null)}>Back</Button>
          <Button
            variant="contained"
            color="error"
            disabled={!cancelReason.trim() || cancelReceiptMutation.isPending}
            onClick={() => cancellingReceipt && cancelReceiptMutation.mutate({ id: cancellingReceipt.id, cancelledReason: cancelReason })}
          >
            Confirm Cancellation
          </Button>
        </DialogActions>
      </Dialog>

      {/* Receipt Modal Preview */}
      {receiptData && (
        <Dialog
          open={Boolean(receiptData)}
          onClose={() => setReceiptData(null)}
          maxWidth="xs"
          fullWidth
          PaperProps={{ sx: { borderRadius: 3 } }}
        >
          <DialogTitle sx={{ fontWeight: 800, textAlign: "center" }}>
            <ReceiptIcon sx={{ fontSize: 48, color: "#22c55e", mb: 1, display: "block", mx: "auto" }} />
            Payment Receipt
          </DialogTitle>
          <DialogContent>
            <Paper variant="outlined" sx={{ p: 3, bgcolor: "#fafafa", borderRadius: 2, textAlign: "center" }}>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                RECEIPT / INVOICE NO: <strong>{receiptData.receiptNo}</strong>
              </Typography>
              <Divider sx={{ my: 1.5 }} />
              <Typography variant="body2" sx={{ mb: 0.5 }}>
                Amount Paid: <strong>₹{Number(receiptData.transaction?.amount || 0).toLocaleString()}</strong>
              </Typography>
              <Typography variant="body2">
                Remaining Dues: <strong>₹{Number(receiptData.balanceDue || 0).toLocaleString()}</strong>
              </Typography>
            </Paper>
          </DialogContent>
          <DialogActions sx={{ justifyContent: "center", pb: 3, gap: 1.5 }}>
            <Button variant="outlined" onClick={() => window.print()}>
              Print Receipt
            </Button>
            <Button variant="contained" onClick={() => setReceiptData(null)} sx={{ borderRadius: 2, px: 3 }}>
              Done
            </Button>
          </DialogActions>
        </Dialog>
      )}

      {/* Add / Edit Class Fee Structure Modal */}
      <Dialog
        open={openStructureModal}
        onClose={() => setOpenStructureModal(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 700 }}>
          {editingStructure ? "Edit Class Fee Structure Item" : "Configure Class Fee Structure Item"}
        </DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 2 }}>
          <FormControl fullWidth size="small">
            <InputLabel>Select Master Fee Head *</InputLabel>
            <Select value={stFeeHead} label="Select Master Fee Head *" onChange={(e) => setStFeeHead(e.target.value)}>
              {feeHeads.length === 0 ? (
                <MenuItem value="Tuition Fee">Tuition Fee</MenuItem>
              ) : (
                feeHeads.map((fh) => (
                  <MenuItem key={fh.id} value={fh.name}>
                    {fh.name} ({fh.code}) — {fh.category}
                  </MenuItem>
                ))
              )}
            </Select>
          </FormControl>

          <TextField
            label="Fee Amount (₹) *"
            type="number"
            size="small"
            fullWidth
            value={stAmount}
            onChange={(e) => setStAmount(Number(e.target.value))}
          />

          <FormControl fullWidth size="small">
            <InputLabel>Apply to Class & Section</InputLabel>
            <Select value={stClassSectionId} label="Apply to Class & Section" onChange={(e) => setStClassSectionId(e.target.value)}>
              <MenuItem value="">All Classes (School-wide)</MenuItem>
              {classSections.map((cs) => (
                <MenuItem key={cs.id} value={cs.id}>
                  {cs.className} - Section {cs.section}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth size="small">
            <InputLabel>Academic Year *</InputLabel>
            <Select value={stAcademicYearId} label="Academic Year *" onChange={(e) => setStAcademicYearId(e.target.value)}>
              {academicYears.map((y) => (
                <MenuItem key={y.id} value={y.id}>
                  {y.label} {y.isCurrent ? "(Current)" : ""}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setOpenStructureModal(false)} variant="outlined">
            Cancel
          </Button>
          <Button
            variant="contained"
            disabled={!stFeeHead || stAmount <= 0 || !stAcademicYearId || saveStructureMutation.isPending}
            onClick={() => saveStructureMutation.mutate()}
            sx={{ borderRadius: 2, px: 3 }}
          >
            {saveStructureMutation.isPending ? "Saving..." : "Save Structure Item"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Create / Edit Master Fee Head Modal */}
      <Dialog
        open={openHeadModal}
        onClose={() => setOpenHeadModal(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 800 }}>
          {editingHead ? `Edit Fee Head — ${editingHead.name}` : "Create Master Fee Head"}
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={8}>
              <TextField
                label="Fee Head Name *"
                size="small"
                fullWidth
                placeholder="e.g. STEM Laboratory & Robotics Fee"
                value={fhName}
                onChange={(e) => setFhName(e.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                label={editingHead ? "Code (Immutable)" : "Unique Code *"}
                size="small"
                fullWidth
                placeholder="e.g. LAB-ROBO"
                value={fhCode}
                disabled={Boolean(editingHead)}
                onChange={(e) => setFhCode(e.target.value.toUpperCase())}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <FormControl fullWidth size="small">
                <InputLabel>Fee Category</InputLabel>
                <Select value={fhCategory} label="Fee Category" onChange={(e) => setFhCategory(e.target.value)}>
                  <MenuItem value="ACADEMIC">Academic / Tuition</MenuItem>
                  <MenuItem value="TRANSPORT">Transport / Bus</MenuItem>
                  <MenuItem value="HOSTEL">Hostel & Boarding</MenuItem>
                  <MenuItem value="EXAMINATION">Examination & Testing</MenuItem>
                  <MenuItem value="ACTIVITY">Sports & Co-curricular</MenuItem>
                  <MenuItem value="DEPOSIT">Refundable Caution Deposit</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6}>
              <FormControl fullWidth size="small">
                <InputLabel>Billing Frequency</InputLabel>
                <Select value={fhFrequency} label="Billing Frequency" onChange={(e) => setFhFrequency(e.target.value)}>
                  <MenuItem value="ANNUAL">Annual (Once per year)</MenuItem>
                  <MenuItem value="TERMWISE">Term-wise (3 Terms)</MenuItem>
                  <MenuItem value="MONTHLY">Monthly (12 Installments)</MenuItem>
                  <MenuItem value="ONE_TIME">One Time (At Admission)</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                label="GST Tax Rate (%)"
                type="number"
                size="small"
                fullWidth
                value={fhGstRate}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setFhGstRate(val);
                  setFhTaxable(val > 0);
                }}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                label="Late Fine per Day (₹)"
                type="number"
                size="small"
                fullWidth
                value={fhLateFine}
                onChange={(e) => setFhLateFine(Number(e.target.value))}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                label="Accounting Ledger Code"
                size="small"
                fullWidth
                placeholder="e.g. 4010-REVENUE"
                value={fhLedgerCode}
                onChange={(e) => setFhLedgerCode(e.target.value)}
              />
            </Grid>

            <Grid item xs={12} sm={6} sx={{ display: "flex", alignItems: "center", gap: 2 }}>
              <FormControlLabel
                control={<Switch checked={fhRefundable} onChange={(e) => setFhRefundable(e.target.checked)} />}
                label="Refundable"
              />
              {editingHead && (
                <FormControlLabel
                  control={<Switch checked={fhActive} onChange={(e) => setFhActive(e.target.checked)} />}
                  label="Active"
                />
              )}
            </Grid>

            <Grid item xs={12}>
              <TextField
                label="Head Description & Notes"
                size="small"
                fullWidth
                multiline
                rows={2}
                placeholder="Describe what this fee covers..."
                value={fhDesc}
                onChange={(e) => setFhDesc(e.target.value)}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setOpenHeadModal(false)} variant="outlined">
            Cancel
          </Button>
          <Button
            variant="contained"
            disabled={!fhName || (!editingHead && !fhCode) || saveHeadMutation.isPending}
            onClick={() => saveHeadMutation.mutate()}
            sx={{ borderRadius: 2, px: 3 }}
          >
            {saveHeadMutation.isPending ? "Saving..." : "Save Fee Head"}
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingStructure)}
        title="Delete Fee Structure Item"
        description={`Delete '${deletingStructure?.feeHead}' (₹${Number(deletingStructure?.amount || 0).toLocaleString()}) from the fee schedule?`}
        severity="warning"
        confirmText="Delete"
        loading={deleteStructureMutation.isPending}
        onConfirm={() => deletingStructure && deleteStructureMutation.mutate(deletingStructure.id)}
        onClose={() => setDeletingStructure(null)}
      />
    </DashboardLayout>
  );
}
