"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Divider,
  Button,
  Avatar,
  Skeleton,
  Tabs,
  Tab,
  Paper,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from "@mui/material";
import {
  ArrowBack as ArrowBackIcon,
  Receipt as LedgerIcon,
  Grade as ExamIcon,
  Class as ClassIcon,
  Add as AddIcon,
  Edit as EditIcon,
} from "@mui/icons-material";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DataTable, Column } from "@/components/ui/DataTable";
import { StudentFormModal } from "@/components/ui/StudentFormModal";
import { useToast } from "@/components/ui/ToastProvider";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { StudentDTO, StudentFullHistoryDTO, FeeLedgerType } from "@school-erp/shared-types";

export default function StudentDetailPage() {
  const router = useRouter();
  const params = useParams();
  const studentId = params.id as string;
  const { showSuccess, showError } = useToast();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState(0);
  const [historySubTab, setHistorySubTab] = useState(0);
  const [openLedgerModal, setOpenLedgerModal] = useState(false);
  const [openEditModal, setOpenEditModal] = useState(false);

  // Form states for Fee Ledger Entry
  const [feeHead, setFeeHead] = useState("");
  const [amount, setAmount] = useState<number>(500);
  const [ledgerType, setLedgerType] = useState<FeeLedgerType>(FeeLedgerType.CHARGE);
  const [term, setTerm] = useState("Annual");
  const [receiptNo, setReceiptNo] = useState("");
  const [notes, setNotes] = useState("");

  const { data: studentRes, isLoading } = useQuery({
    queryKey: ["student", studentId],
    queryFn: () => apiClient<StudentDTO>(`/students/${studentId}`),
  });

  const { data: historyRes, isLoading: loadingHistory } = useQuery({
    queryKey: ["student-history", studentId],
    queryFn: () => apiClient<StudentFullHistoryDTO>(`/students/${studentId}/history`),
  });

  const student = studentRes?.data;
  const historyData = historyRes?.data;

  const addLedgerMutation = useMutation({
    mutationFn: () =>
      apiClient(`/students/${studentId}/fee-ledger`, {
        method: "POST",
        body: JSON.stringify({
          academicYearId: historyData?.enrollmentHistory[0]?.academicYearId || "current",
          term,
          feeHead,
          amount: Number(amount),
          type: ledgerType,
          receiptNo: receiptNo || undefined,
          notes: notes || undefined,
        }),
      }),
    onSuccess: (res) => {
      if (!res.success) {
        showError(res.error, "Failed to record fee ledger entry");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["student-history", studentId] });
      setOpenLedgerModal(false);
      setFeeHead("");
      setAmount(500);
      setReceiptNo("");
      setNotes("");
      showSuccess("Fee ledger entry recorded successfully.");
    },
    onError: (err) => showError(err, "Failed to record fee ledger entry"),
  });

  if (isLoading) {
    return (
      <DashboardLayout>
        <PageHeader title="Student Profile" breadcrumbs={[{ label: "Students", href: "/students" }, { label: "Loading..." }]} />
        <Card variant="outlined" sx={{ p: 4, borderRadius: 3 }}>
          <Box sx={{ display: "flex", gap: 2, mb: 4 }}>
            <Skeleton variant="circular" width={64} height={64} />
            <Box sx={{ width: "50%" }}>
              <Skeleton variant="text" height={32} width="60%" />
              <Skeleton variant="text" height={20} width="40%" />
            </Box>
          </Box>
          <Skeleton variant="rectangular" height={160} sx={{ borderRadius: 2 }} />
        </Card>
      </DashboardLayout>
    );
  }

  if (!student) {
    return (
      <DashboardLayout>
        <PageHeader title="Student Profile" breadcrumbs={[{ label: "Students", href: "/students" }, { label: "Not Found" }]} />
        <EmptyState
          title="Student Record Not Found"
          description="The student profile you requested does not exist or has been removed."
          actionLabel="Back to Student Directory"
          onAction={() => router.push("/students")}
        />
      </DashboardLayout>
    );
  }

  const feeLedgerColumns: Column<any>[] = [
    {
      id: "entryDate",
      label: "Date",
      minWidth: 120,
      format: (val) => new Date(val).toLocaleDateString(),
    },
    {
      id: "term",
      label: "Term",
      minWidth: 100,
      format: (val) => val || "Annual",
    },
    {
      id: "feeHead",
      label: "Fee Head Description",
      minWidth: 200,
      format: (val, row) => (
        <Box>
          <Typography variant="body2" fontWeight={600}>
            {val}
          </Typography>
          {row.notes && (
            <Typography variant="caption" color="text.secondary">
              {row.notes}
            </Typography>
          )}
        </Box>
      ),
    },
    {
      id: "type",
      label: "Ledger Type",
      minWidth: 130,
      format: (val) => (
        <Chip
          label={val}
          color={val === "CHARGE" ? "error" : val === "PAYMENT" ? "success" : "info"}
          size="small"
          sx={{ fontWeight: 700 }}
        />
      ),
    },
    {
      id: "amount",
      label: "Amount (₹)",
      minWidth: 120,
      format: (val, row) => (
        <Typography
          variant="body2"
          fontWeight={700}
          color={row.type === "CHARGE" ? "error.main" : "success.main"}
        >
          {row.type === "CHARGE" ? `+₹${Number(val).toLocaleString()}` : `-₹${Number(val).toLocaleString()}`}
        </Typography>
      ),
    },
    {
      id: "receiptNo",
      label: "Receipt No",
      minWidth: 130,
      format: (val) => (val ? <Chip label={val} size="small" variant="outlined" /> : "-"),
    },
  ];

  const examHistoryColumns: Column<any>[] = [
    {
      id: "exam",
      label: "Exam Title",
      minWidth: 180,
      format: (_, row) => row.exam?.name || "Term Exam",
    },
    {
      id: "academicYear",
      label: "Academic Year",
      minWidth: 140,
      format: (_, row) => row.exam?.academicYear?.label || "-",
    },
    {
      id: "subject",
      label: "Subject",
      minWidth: 160,
      format: (_, row) => row.subject?.name || "-",
    },
    {
      id: "marksObtained",
      label: "Score",
      minWidth: 120,
      format: (_, row) => `${row.marksObtained} / ${row.maxMarks}`,
    },
    {
      id: "grade",
      label: "Grade",
      minWidth: 100,
      format: (val) => <Chip label={val || "Pass"} color="primary" size="small" sx={{ fontWeight: 700 }} />,
    },
  ];

  const enrollmentHistoryColumns: Column<any>[] = [
    {
      id: "academicYear",
      label: "Academic Year",
      minWidth: 150,
      format: (_, row) => row.academicYear?.label || "Current",
    },
    {
      id: "className",
      label: "Class / Grade",
      minWidth: 140,
      format: (val) => val || "Grade 10",
    },
    {
      id: "section",
      label: "Section",
      minWidth: 100,
      format: (val) => val || "A",
    },
    {
      id: "status",
      label: "Academic Status",
      minWidth: 130,
      format: (val) => <StatusBadge status={val} />,
    },
    {
      id: "createdAt",
      label: "Enrollment Date",
      minWidth: 150,
      format: (val) => new Date(val).toLocaleDateString(),
    },
  ];

  return (
    <DashboardLayout>
      <PageHeader
        title={`${student.firstName} ${student.middleName ? `${student.middleName} ` : ""}${student.lastName}`}
        subtitle={`Admission No: ${student.admissionNo}`}
        breadcrumbs={[{ label: "Students", href: "/students" }, { label: `${student.firstName} ${student.lastName}` }]}
        actionLabel="Edit Student Profile"
        actionIcon={<EditIcon />}
        onAction={() => setOpenEditModal(true)}
      >
        <Button
          variant="outlined"
          startIcon={<ArrowBackIcon />}
          onClick={() => router.push("/students")}
          sx={{ borderRadius: 2, textTransform: "none", fontWeight: 600 }}
        >
          Back to Directory
        </Button>
      </PageHeader>

      <Card variant="outlined" sx={{ borderRadius: 3, mb: 3 }}>
        <CardContent sx={{ p: 4 }}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 3, mb: 3 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 3 }}>
              <Avatar sx={{ width: 72, height: 72, bgcolor: "#4f46e5", fontSize: "2rem", fontWeight: 700 }}>
                {student.firstName[0]}
              </Avatar>
              <Box>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 0.5, flexWrap: "wrap" }}>
                  <Typography variant="h4" sx={{ fontWeight: 800, color: "#0f172a" }}>
                    {student.firstName} {student.middleName ? `${student.middleName} ` : ""}{student.lastName}
                  </Typography>
                  <StatusBadge status={student.status} />
                </Box>
                <Typography variant="body2" color="#64748b">
                  System Admission Number: <strong>{student.admissionNo}</strong>
                  {student.classSection
                    ? ` • Class: ${student.classSection.className} - ${student.classSection.section}`
                    : student.classId
                    ? ` • Class: ${student.classId}`
                    : ""}
                  {student.rollNumber ? ` • Roll No: ${student.rollNumber}` : ""}
                </Typography>
              </Box>
            </Box>
          </Box>

          <Box sx={{ borderBottom: 1, borderColor: "divider", mb: 3 }}>
            <Tabs value={activeTab} onChange={(_, val) => setActiveTab(val)}>
              <Tab label="Profile Overview" />
              <Tab label="Longitudinal History & Financial Ledger" />
            </Tabs>
          </Box>

          {activeTab === 0 && (
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Paper variant="outlined" sx={{ p: 3, borderRadius: 2.5 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2, color: "primary.main" }}>
                    Personal & Academic Information
                  </Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={6} sm={4}>
                      <Typography variant="caption" color="text.secondary">Class & Section</Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {student.classSection
                          ? `${student.classSection.className} - ${student.classSection.section}`
                          : student.classId || "-"}
                      </Typography>
                    </Grid>
                    <Grid item xs={6} sm={4}>
                      <Typography variant="caption" color="text.secondary">Roll Number</Typography>
                      <Typography variant="body2" fontWeight={600}>{student.rollNumber || "-"}</Typography>
                    </Grid>
                    <Grid item xs={6} sm={4}>
                      <Typography variant="caption" color="text.secondary">Gender</Typography>
                      <Typography variant="body2" fontWeight={600}>{student.gender || "-"}</Typography>
                    </Grid>
                    <Grid item xs={6} sm={4}>
                      <Typography variant="caption" color="text.secondary">Date of Birth</Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {student.dob ? new Date(student.dob).toLocaleDateString() : "-"}
                      </Typography>
                    </Grid>
                    <Grid item xs={6} sm={4}>
                      <Typography variant="caption" color="text.secondary">Blood Group</Typography>
                      <Typography variant="body2" fontWeight={600}>{student.bloodGroup || "-"}</Typography>
                    </Grid>
                    <Grid item xs={6} sm={4}>
                      <Typography variant="caption" color="text.secondary">Category</Typography>
                      <Typography variant="body2" fontWeight={600}>{student.category || "-"}</Typography>
                    </Grid>
                    <Grid item xs={6} sm={4}>
                      <Typography variant="caption" color="text.secondary">Nationality</Typography>
                      <Typography variant="body2" fontWeight={600}>{student.nationality || "-"}</Typography>
                    </Grid>
                    <Grid item xs={6} sm={4}>
                      <Typography variant="caption" color="text.secondary">Religion</Typography>
                      <Typography variant="body2" fontWeight={600}>{student.religion || "-"}</Typography>
                    </Grid>
                    <Grid item xs={6} sm={4}>
                      <Typography variant="caption" color="text.secondary">Aadhaar / UID</Typography>
                      <Typography variant="body2" fontWeight={600}>{student.aadhaarNumber || "-"}</Typography>
                    </Grid>
                    <Grid item xs={6} sm={4}>
                      <Typography variant="caption" color="text.secondary">Enrolled Date</Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {new Date(student.createdAt).toLocaleDateString()}
                      </Typography>
                    </Grid>
                  </Grid>
                </Paper>
              </Grid>

              <Grid item xs={12} md={6}>
                <Paper variant="outlined" sx={{ p: 3, borderRadius: 2.5 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2, color: "primary.main" }}>
                    Contact & Residential Address
                  </Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Student Phone</Typography>
                      <Typography variant="body2" fontWeight={600}>{student.phone || "-"}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Student Email</Typography>
                      <Typography variant="body2" fontWeight={600}>{student.email || "-"}</Typography>
                    </Grid>
                    <Grid item xs={12}>
                      <Typography variant="caption" color="text.secondary">Address</Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {[student.address, student.city, student.state, student.postalCode].filter(Boolean).join(", ") || "-"}
                      </Typography>
                    </Grid>
                  </Grid>
                </Paper>
              </Grid>

              <Grid item xs={12} md={6}>
                <Paper variant="outlined" sx={{ p: 3, borderRadius: 2.5 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2, color: "primary.main" }}>
                    Parents & Guardian Contacts
                  </Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Primary Guardian</Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {student.guardianName || "-"}{student.guardianRelation ? ` (${student.guardianRelation})` : ""}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Guardian Phone / Email</Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {[student.guardianPhone, student.guardianEmail].filter(Boolean).join(" • ") || "-"}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Father</Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {[student.fatherName, student.fatherOccupation].filter(Boolean).join(" • ") || "-"}
                      </Typography>
                      {student.fatherPhone && <Typography variant="caption" color="text.secondary">{student.fatherPhone}</Typography>}
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Mother</Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {[student.motherName, student.motherOccupation].filter(Boolean).join(" • ") || "-"}
                      </Typography>
                      {student.motherPhone && <Typography variant="caption" color="text.secondary">{student.motherPhone}</Typography>}
                    </Grid>
                  </Grid>
                </Paper>
              </Grid>

              <Grid item xs={12} md={6}>
                <Paper variant="outlined" sx={{ p: 3, borderRadius: 2.5 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2, color: "error.main" }}>
                    Health & Emergency Information
                  </Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Emergency Contact</Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {student.emergencyContactName || "-"}
                        {student.emergencyContactRelation ? ` (${student.emergencyContactRelation})` : ""}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Emergency Phone</Typography>
                      <Typography variant="body2" fontWeight={600}>{student.emergencyContactPhone || "-"}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Medical Conditions</Typography>
                      <Typography variant="body2" fontWeight={600}>{student.medicalConditions || "None reported"}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Known Allergies</Typography>
                      <Typography variant="body2" fontWeight={600}>{student.allergies || "None reported"}</Typography>
                    </Grid>
                  </Grid>
                </Paper>
              </Grid>
            </Grid>
          )}

          {activeTab === 1 && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
              {/* Financial Balance Summary Banner */}
              <Paper variant="outlined" sx={{ p: 3, bgcolor: "#f8fafc", borderRadius: 3 }}>
                <Grid container spacing={2} alignItems="center">
                  <Grid item xs={12} sm={4}>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>Derived Running Fee Balance</Typography>
                    <Typography
                      variant="h4"
                      fontWeight={800}
                      color={(historyData?.derivedBalance || 0) > 0 ? "error.main" : "success.main"}
                    >
                      ₹{(historyData?.derivedBalance || 0).toLocaleString()}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={8} sx={{ textAlign: { sm: "right" } }}>
                    <Button
                      variant="contained"
                      startIcon={<AddIcon />}
                      onClick={() => setOpenLedgerModal(true)}
                      sx={{ background: "linear-gradient(135deg, #4f46e5 0%, #3730a3 100%)" }}
                    >
                      Post Fee Ledger Entry
                    </Button>
                  </Grid>
                </Grid>
              </Paper>

              <Box sx={{ borderBottom: 1, borderColor: "divider" }}>
                <Tabs value={historySubTab} onChange={(_, val) => setHistorySubTab(val)}>
                  <Tab icon={<LedgerIcon fontSize="small" />} iconPosition="start" label="Fee Ledger History" />
                  <Tab icon={<ExamIcon fontSize="small" />} iconPosition="start" label="Exam & Marks History" />
                  <Tab icon={<ClassIcon fontSize="small" />} iconPosition="start" label="Class Enrollment History" />
                </Tabs>
              </Box>

              {historySubTab === 0 && (
                <DataTable
                  columns={feeLedgerColumns}
                  data={historyData?.feeLedgers || []}
                  loading={loadingHistory}
                  emptyTitle="No Fee Ledger History"
                  emptyMessage="No financial ledger entries recorded yet. Click 'Post Fee Ledger Entry' to add one."
                  emptyActionText="Post Fee Ledger Entry"
                  onEmptyAction={() => setOpenLedgerModal(true)}
                />
              )}

              {historySubTab === 1 && (
                <DataTable
                  columns={examHistoryColumns}
                  data={historyData?.examHistory || []}
                  loading={loadingHistory}
                  emptyTitle="No Exam History Records"
                  emptyMessage="No historical exam marks recorded for this student."
                />
              )}

              {historySubTab === 2 && (
                <DataTable
                  columns={enrollmentHistoryColumns}
                  data={historyData?.enrollmentHistory || []}
                  loading={loadingHistory}
                  emptyTitle="No Class Enrollment History"
                  emptyMessage="No class promotion or enrollment history recorded."
                />
              )}
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Post Fee Ledger Entry Dialog */}
      <Dialog open={openLedgerModal} onClose={() => setOpenLedgerModal(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Post Student Fee Ledger Entry</DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 2 }}>
          <FormControl fullWidth size="small">
            <InputLabel>Ledger Entry Type</InputLabel>
            <Select
              value={ledgerType}
              label="Ledger Entry Type"
              onChange={(e) => setLedgerType(e.target.value as FeeLedgerType)}
            >
              <MenuItem value={FeeLedgerType.CHARGE}>CHARGE (Fee Head Debit)</MenuItem>
              <MenuItem value={FeeLedgerType.PAYMENT}>PAYMENT (Fee Payment Credit)</MenuItem>
              <MenuItem value={FeeLedgerType.DISCOUNT}>DISCOUNT (Scholarship Reduction)</MenuItem>
              <MenuItem value={FeeLedgerType.WAIVER}>WAIVER (Fee Head Waiver)</MenuItem>
            </Select>
          </FormControl>

          <TextField
            label="Fee Head / Description"
            fullWidth
            placeholder="e.g. Tuition Fee Q1, Bus Fee Charge"
            value={feeHead}
            onChange={(e) => setFeeHead(e.target.value)}
          />

          <TextField
            label="Amount (₹)"
            type="number"
            fullWidth
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
          />

          <TextField
            label="Receipt No (Optional)"
            fullWidth
            placeholder="REC-00123"
            value={receiptNo}
            onChange={(e) => setReceiptNo(e.target.value)}
          />

          <TextField
            label="Notes / Remarks (Optional)"
            fullWidth
            multiline
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenLedgerModal(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={() => addLedgerMutation.mutate()}
            disabled={!feeHead || !amount || addLedgerMutation.isPending}
          >
            Save Entry
          </Button>
        </DialogActions>
      </Dialog>

      <StudentFormModal
        open={openEditModal}
        onClose={() => setOpenEditModal(false)}
        student={student}
      />
    </DashboardLayout>
  );
}
