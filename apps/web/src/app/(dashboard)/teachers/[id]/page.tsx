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
  IconButton,
  Tooltip,
} from "@mui/material";
import {
  ArrowBack as ArrowBackIcon,
  School as QualificationIcon,
  Payments as SalaryIcon,
  Class as AssignmentIcon,
  Person as PersonIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Star as StarIcon,
} from "@mui/icons-material";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { DataTable, Column } from "@/components/ui/DataTable";
import { TeacherFormModal } from "@/components/ui/TeacherFormModal";
import { useToast } from "@/components/ui/ToastProvider";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { TeacherDTO, TeacherFullHistoryDTO } from "@school-erp/shared-types";

export default function TeacherDetailPage() {
  const router = useRouter();
  const params = useParams();
  const teacherId = params.id as string;
  const { showSuccess, showError } = useToast();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState(0);

  // Modal states
  const [openEditModal, setOpenEditModal] = useState(false);
  const [openQualModal, setOpenQualModal] = useState(false);
  const [editingQual, setEditingQual] = useState<any | null>(null);
  const [openSalaryModal, setOpenSalaryModal] = useState(false);

  // Form states for Qualification
  const [degree, setDegree] = useState("");
  const [institution, setInstitution] = useState("");
  const [yearObtained, setYearObtained] = useState<number>(new Date().getFullYear());

  // Form states for Salary Revision (in INR ₹)
  const [effectiveFrom, setEffectiveFrom] = useState(new Date().toISOString().split("T")[0]);
  const [basic, setBasic] = useState<number>(45000);
  const [hra, setHra] = useState<number>(18000);
  const [transport, setTransport] = useState<number>(4000);
  const [tax, setTax] = useState<number>(5000);
  const [pf, setPf] = useState<number>(3600);
  const [salaryNotes, setSalaryNotes] = useState("");

  const { data: teacherRes, isLoading } = useQuery({
    queryKey: ["teacher", teacherId],
    queryFn: () => apiClient<TeacherDTO>(`/teachers/${teacherId}`),
  });

  const { data: historyRes, isLoading: loadingHistory } = useQuery({
    queryKey: ["teacher-history", teacherId],
    queryFn: () => apiClient<TeacherFullHistoryDTO>(`/teachers/${teacherId}/history`),
  });

  const teacher = teacherRes?.data;
  const historyData = historyRes?.data;

  const saveQualMutation = useMutation({
    mutationFn: () => {
      const payload = { degree, institution: institution || null, yearObtained: Number(yearObtained) || null };
      if (editingQual) {
        return apiClient(`/teachers/${teacherId}/qualifications/${editingQual.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      }
      return apiClient(`/teachers/${teacherId}/qualifications`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
    onSuccess: (res) => {
      if (!res.success) {
        showError(res.error, "Failed to save qualification record");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["teacher-history", teacherId] });
      setOpenQualModal(false);
      setEditingQual(null);
      setDegree("");
      setInstitution("");
      showSuccess(editingQual ? "Qualification record updated." : "Qualification record added to teacher history.");
    },
    onError: (err) => showError(err, "Failed to save qualification record"),
  });

  const deleteQualMutation = useMutation({
    mutationFn: (qualId: string) =>
      apiClient(`/teachers/${teacherId}/qualifications/${qualId}`, {
        method: "DELETE",
      }),
    onSuccess: (res) => {
      if (!res.success) {
        showError(res.error, "Failed to delete qualification record");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["teacher-history", teacherId] });
      showSuccess("Qualification record removed.");
    },
    onError: (err) => showError(err, "Failed to delete qualification record"),
  });

  const addSalaryMutation = useMutation({
    mutationFn: () =>
      apiClient(`/teachers/${teacherId}/salary-revisions`, {
        method: "POST",
        body: JSON.stringify({
          effectiveFrom,
          basic: Number(basic),
          allowances: { HRA: Number(hra), Transport: Number(transport) },
          deductions: { Tax: Number(tax), PF: Number(pf) },
          notes: salaryNotes || undefined,
        }),
      }),
    onSuccess: (res) => {
      if (!res.success) {
        showError(res.error, "Failed to record salary revision");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["teacher-history", teacherId] });
      setOpenSalaryModal(false);
      setSalaryNotes("");
      showSuccess("Effective-dated salary structure revision recorded.");
    },
    onError: (err) => showError(err, "Failed to record salary revision"),
  });

  if (isLoading) {
    return (
      <DashboardLayout>
        <PageHeader title="Faculty Profile" breadcrumbs={[{ label: "Teachers", href: "/teachers" }, { label: "Loading..." }]} />
        <Card variant="outlined" sx={{ p: 4, borderRadius: 3 }}>
          <Skeleton variant="rectangular" height={200} sx={{ borderRadius: 2 }} />
        </Card>
      </DashboardLayout>
    );
  }

  if (!teacher) {
    return (
      <DashboardLayout>
        <PageHeader title="Faculty Profile" breadcrumbs={[{ label: "Teachers", href: "/teachers" }, { label: "Not Found" }]} />
        <EmptyState
          title="Teacher Record Not Found"
          description="The teacher profile you requested does not exist or has been removed."
          actionLabel="Back to Directory"
          onAction={() => router.push("/teachers")}
        />
      </DashboardLayout>
    );
  }

  const qualColumns: Column<any>[] = [
    { id: "degree", label: "Degree / Qualification", minWidth: 200, format: (val) => <Typography variant="body2" fontWeight={700}>{val}</Typography> },
    { id: "institution", label: "University / Institution", minWidth: 200, format: (val) => val || "-" },
    { id: "yearObtained", label: "Year Obtained", minWidth: 120, format: (val) => val || "-" },
    { id: "addedOn", label: "Recorded Date", minWidth: 140, format: (val) => new Date(val).toLocaleDateString() },
    {
      id: "actions",
      label: "Actions",
      align: "right",
      minWidth: 120,
      format: (_, row) => (
        <Box sx={{ display: "flex", gap: 0.5, justifyContent: "flex-end" }}>
          <Tooltip title="Edit Qualification">
            <IconButton
              size="small"
              color="primary"
              onClick={() => {
                setEditingQual(row);
                setDegree(row.degree || "");
                setInstitution(row.institution || "");
                setYearObtained(row.yearObtained || new Date().getFullYear());
                setOpenQualModal(true);
              }}
            >
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete Qualification">
            <IconButton size="small" color="error" onClick={() => deleteQualMutation.mutate(row.id)}>
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ];

  const salaryColumns: Column<any>[] = [
    { id: "effectiveFrom", label: "Effective From", minWidth: 130, format: (val) => new Date(val).toLocaleDateString() },
    { id: "basic", label: "Basic Pay (₹)", minWidth: 130, format: (val) => `₹${Number(val).toLocaleString()}` },
    {
      id: "allowances",
      label: "Allowances (₹)",
      minWidth: 150,
      format: (val: any) => `+₹${Object.values((val as Record<string, any>) || {}).reduce((a: any, b: any) => a + Number(b), 0).toLocaleString()}`,
    },
    {
      id: "deductions",
      label: "Deductions (₹)",
      minWidth: 150,
      format: (val: any) => `-₹${Object.values((val as Record<string, any>) || {}).reduce((a: any, b: any) => a + Number(b), 0).toLocaleString()}`,
    },
    {
      id: "netSalary",
      label: "Effective Net Pay (₹)",
      minWidth: 160,
      format: (val) => <Typography variant="body2" fontWeight={800} color="primary.main">₹{Number(val).toLocaleString()}</Typography>,
    },
    { id: "notes", label: "Revision Notes", minWidth: 160, format: (val) => val || "-" },
  ];

  const assignmentColumns: Column<any>[] = [
    { id: "academicYear", label: "Academic Year", minWidth: 150, format: (_, row) => row.academicYear?.label || "Current Session" },
    { id: "className", label: "Class / Grade", minWidth: 130, format: (val) => val || "-" },
    { id: "section", label: "Section", minWidth: 100, format: (val) => val || "-" },
    { id: "subjectName", label: "Mapped Subject", minWidth: 160, format: (val) => <Chip label={val || "Core"} color="primary" size="small" sx={{ fontWeight: 700 }} /> },
  ];

  const isClassTeacher = teacher.representedClasses && teacher.representedClasses.length > 0;

  return (
    <DashboardLayout>
      <PageHeader
        title={`${teacher.firstName} ${teacher.middleName ? `${teacher.middleName} ` : ""}${teacher.lastName}`}
        subtitle={`Emp ID: ${teacher.employeeId || "Not Assigned"} • ${teacher.designation || "Faculty Member"}${teacher.department ? ` (${teacher.department})` : ""}`}
        breadcrumbs={[{ label: "Teachers", href: "/teachers" }, { label: `${teacher.firstName} ${teacher.lastName}` }]}
        actionLabel="Edit Faculty Profile"
        actionIcon={<EditIcon />}
        onAction={() => setOpenEditModal(true)}
      >
        <Button
          variant="outlined"
          startIcon={<ArrowBackIcon />}
          onClick={() => router.push("/teachers")}
          sx={{ borderRadius: 2, textTransform: "none", fontWeight: 600 }}
        >
          Back to Directory
        </Button>
      </PageHeader>

      {/* Primary Identity Card Banner */}
      <Card variant="outlined" sx={{ borderRadius: 3, mb: 3 }}>
        <CardContent sx={{ p: 4 }}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 3, mb: 3 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 3 }}>
              <Avatar sx={{ width: 80, height: 80, bgcolor: "#2563eb", fontSize: "2.2rem", fontWeight: 800 }}>
                {teacher.firstName[0]}
              </Avatar>
              <Box>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
                  <Typography variant="h4" sx={{ fontWeight: 800, color: "#0f172a" }}>
                    {teacher.firstName} {teacher.middleName ? `${teacher.middleName} ` : ""}{teacher.lastName}
                  </Typography>
                  <Chip
                    label={teacher.employeeId || "Not Assigned"}
                    color={teacher.employeeId ? "primary" : "default"}
                    variant={teacher.employeeId ? "filled" : "outlined"}
                    sx={{ fontWeight: 800 }}
                  />
                  <Chip label={teacher.status || "ACTIVE"} color={teacher.status === "INACTIVE" ? "default" : "success"} size="small" sx={{ fontWeight: 700 }} />
                </Box>
                <Typography variant="body2" color="#64748b" sx={{ mt: 0.5 }}>
                  {teacher.designation || "Faculty Member"} • {teacher.department || "Department unassigned"} • Joined:{" "}
                  <strong>{teacher.joinDate ? new Date(teacher.joinDate).toLocaleDateString() : "Not set"}</strong>
                </Typography>
              </Box>
            </Box>

            {/* Class Teacher Prominent Badge */}
            {isClassTeacher && (
              <Paper
                variant="outlined"
                sx={{
                  p: 2,
                  bgcolor: "#f0fdf4",
                  borderColor: "#86efac",
                  borderRadius: 2.5,
                  display: "flex",
                  alignItems: "center",
                  gap: 1.5,
                }}
              >
                <StarIcon sx={{ color: "#16a34a", fontSize: 28 }} />
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>
                    OFFICIAL CLASS TEACHER REPRESENTATIVE
                  </Typography>
                  <Typography variant="subtitle1" fontWeight={800} color="#15803d">
                    Class {teacher.representedClasses?.[0]?.className} - Section {teacher.representedClasses?.[0]?.section}
                  </Typography>
                </Box>
                <Button
                  variant="contained"
                  size="small"
                  color="success"
                  onClick={() => router.push("/attendance")}
                  sx={{ ml: 1, borderRadius: 2, fontWeight: 700, textTransform: "none" }}
                >
                  Mark Attendance
                </Button>
              </Paper>
            )}
          </Box>

          <Box sx={{ borderBottom: 1, borderColor: "divider", mb: 3 }}>
            <Tabs value={activeTab} onChange={(_, val) => setActiveTab(val)}>
              <Tab icon={<PersonIcon fontSize="small" />} iconPosition="start" label="Faculty Profile & Credentials" />
              <Tab icon={<AssignmentIcon fontSize="small" />} iconPosition="start" label="Class & Teaching Assignments" />
              <Tab icon={<SalaryIcon fontSize="small" />} iconPosition="start" label="Salary & Compensation History" />
              <Tab icon={<QualificationIcon fontSize="small" />} iconPosition="start" label="Academic Qualifications" />
            </Tabs>
          </Box>

          {/* TAB 0: Faculty Profile & Credentials */}
          {activeTab === 0 && (
            <Grid container spacing={3}>
              {/* Personal & Demographic */}
              <Grid item xs={12} md={6}>
                <Paper variant="outlined" sx={{ p: 3, borderRadius: 2.5 }}>
                  <Typography variant="subtitle1" fontWeight={700} color="primary.main" gutterBottom>
                    Personal & Identification Details
                  </Typography>
                  <Grid container spacing={2} sx={{ mt: 0.5 }}>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Gender</Typography>
                      <Typography variant="body2" fontWeight={600}>{teacher.gender || "-"}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Date of Birth</Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {teacher.dob ? new Date(teacher.dob).toLocaleDateString() : "-"}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Blood Group</Typography>
                      <Typography variant="body2" fontWeight={600}>{teacher.bloodGroup || "-"}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Employment Type</Typography>
                      <Typography variant="body2" fontWeight={600}>{teacher.employmentType || "-"}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Experience (Years)</Typography>
                      <Typography variant="body2" fontWeight={600}>{teacher.experienceYears ?? "-"}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Highest Qualification</Typography>
                      <Typography variant="body2" fontWeight={600}>{teacher.qualification || "-"}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">PAN Card Number</Typography>
                      <Typography variant="body2" fontWeight={600}>{teacher.panNumber || "-"}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Aadhaar UID</Typography>
                      <Typography variant="body2" fontWeight={600}>{teacher.aadhaarNumber || "-"}</Typography>
                    </Grid>
                  </Grid>
                </Paper>
              </Grid>

              {/* Contact & Emergency */}
              <Grid item xs={12} md={6}>
                <Paper variant="outlined" sx={{ p: 3, borderRadius: 2.5 }}>
                  <Typography variant="subtitle1" fontWeight={700} color="primary.main" gutterBottom>
                    Contact & Residential Details
                  </Typography>
                  <Grid container spacing={2} sx={{ mt: 0.5 }}>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Contact Phone</Typography>
                      <Typography variant="body2" fontWeight={600}>{teacher.phone || "-"}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Official Email</Typography>
                      <Typography variant="body2" fontWeight={600}>{teacher.email || teacher.user?.email || "-"}</Typography>
                    </Grid>
                    <Grid item xs={12}>
                      <Typography variant="caption" color="text.secondary">Residential Address</Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {[teacher.address, teacher.city, teacher.state, teacher.postalCode].filter(Boolean).join(", ") || "-"}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Emergency Contact Person</Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {teacher.emergencyContactName || "-"}
                        {teacher.emergencyContactRelation ? ` (${teacher.emergencyContactRelation})` : ""}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Emergency Phone</Typography>
                      <Typography variant="body2" fontWeight={600}>{teacher.emergencyContactPhone || "-"}</Typography>
                    </Grid>
                  </Grid>
                </Paper>
              </Grid>

              {/* Banking & Direct Deposit Details */}
              <Grid item xs={12}>
                <Paper variant="outlined" sx={{ p: 3, borderRadius: 2.5, bgcolor: "#fafafa" }}>
                  <Typography variant="subtitle1" fontWeight={700} color="primary.main" gutterBottom>
                    Statutory Banking & Payroll Transfer Account
                  </Typography>
                  <Grid container spacing={2} sx={{ mt: 0.5 }}>
                    <Grid item xs={12} sm={4}>
                      <Typography variant="caption" color="text.secondary">Bank Name</Typography>
                      <Typography variant="body1" fontWeight={700}>{teacher.bankName || "Not provided"}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <Typography variant="caption" color="text.secondary">Account Number</Typography>
                      <Typography variant="body1" fontWeight={700}>{teacher.bankAccountNo || "Not provided"}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <Typography variant="caption" color="text.secondary">IFSC Code</Typography>
                      <Typography variant="body1" fontWeight={700}>{teacher.ifscCode || "Not provided"}</Typography>
                    </Grid>
                  </Grid>
                </Paper>
              </Grid>
            </Grid>
          )}

          {/* TAB 1: Class & Teaching Assignments */}
          {activeTab === 1 && (
            <Box>
              <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
                Assigned Subject Classes & Rosters
              </Typography>
              <DataTable
                columns={assignmentColumns}
                data={historyData?.assignments || []}
                loading={loadingHistory}
                emptyTitle="No Teaching Assignments Found"
                emptyMessage="No subjects or class sections mapped to this faculty member for the current academic session."
              />
            </Box>
          )}

          {/* TAB 2: Salary & Compensation History */}
          {activeTab === 2 && (
            <Box>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
                <Typography variant="subtitle1" fontWeight={700}>
                  Effective-Dated Salary Revisions & Structure Trail
                </Typography>
                <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpenSalaryModal(true)}>
                  Record Salary Revision
                </Button>
              </Box>
              <DataTable
                columns={salaryColumns}
                data={historyData?.salaryHistory || []}
                loading={loadingHistory}
                emptyTitle="No Salary Revisions Recorded"
                emptyMessage="No effective-dated salary records registered for this teacher."
              />
            </Box>
          )}

          {/* TAB 3: Academic Qualifications */}
          {activeTab === 3 && (
            <Box>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
                <Typography variant="subtitle1" fontWeight={700}>
                  Institutional Qualifications & Certifications
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={() => {
                    setEditingQual(null);
                    setDegree("");
                    setInstitution("");
                    setYearObtained(new Date().getFullYear());
                    setOpenQualModal(true);
                  }}
                >
                  Add Qualification
                </Button>
              </Box>
              <DataTable
                columns={qualColumns}
                data={historyData?.qualifications || []}
                loading={loadingHistory}
                emptyTitle="No Qualification History"
                emptyMessage="No academic qualification records registered yet."
              />
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit Qualification Modal */}
      <Dialog open={openQualModal} onClose={() => setOpenQualModal(false)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ fontWeight: 700 }}>
          {editingQual ? "Edit Academic Qualification" : "Add Academic Qualification"}
        </DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            size="small"
            label="Degree / Diploma"
            placeholder="e.g. M.Ed. / B.Sc. Mathematics"
            value={degree}
            onChange={(e) => setDegree(e.target.value)}
            sx={{ my: 1.5 }}
          />
          <TextField
            fullWidth
            size="small"
            label="Institution / University"
            placeholder="e.g. University of Delhi"
            value={institution}
            onChange={(e) => setInstitution(e.target.value)}
            sx={{ my: 1.5 }}
          />
          <TextField
            fullWidth
            size="small"
            type="number"
            label="Year Obtained"
            value={yearObtained}
            onChange={(e) => setYearObtained(Number(e.target.value))}
            sx={{ my: 1.5 }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setOpenQualModal(false)} variant="outlined">
            Cancel
          </Button>
          <Button
            variant="contained"
            disabled={!degree || saveQualMutation.isPending}
            onClick={() => saveQualMutation.mutate()}
            sx={{ borderRadius: 2 }}
          >
            {saveQualMutation.isPending ? "Saving..." : "Save Qualification"}
          </Button>
        </DialogActions>
      </Dialog>

      <TeacherFormModal
        open={openEditModal}
        onClose={() => setOpenEditModal(false)}
        teacher={teacher}
      />

      {/* Record Salary Revision Modal */}
      <Dialog open={openSalaryModal} onClose={() => setOpenSalaryModal(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ fontWeight: 700 }}>Record Salary Revision (INR ₹)</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                type="date"
                label="Effective From"
                InputLabelProps={{ shrink: true }}
                value={effectiveFrom}
                onChange={(e) => setEffectiveFrom(e.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                type="number"
                label="Basic Pay (₹)"
                value={basic}
                onChange={(e) => setBasic(Number(e.target.value))}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                type="number"
                label="HRA Allowance (₹)"
                value={hra}
                onChange={(e) => setHra(Number(e.target.value))}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                type="number"
                label="Transport Allowance (₹)"
                value={transport}
                onChange={(e) => setTransport(Number(e.target.value))}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                type="number"
                label="TDS / Tax Deduction (₹)"
                value={tax}
                onChange={(e) => setTax(Number(e.target.value))}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                type="number"
                label="Provident Fund / PF (₹)"
                value={pf}
                onChange={(e) => setPf(Number(e.target.value))}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                size="small"
                label="Revision Notes"
                placeholder="e.g. Annual increment or performance bonus"
                value={salaryNotes}
                onChange={(e) => setSalaryNotes(e.target.value)}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setOpenSalaryModal(false)} variant="outlined">
            Cancel
          </Button>
          <Button
            variant="contained"
            disabled={addSalaryMutation.isPending}
            onClick={() => addSalaryMutation.mutate()}
            sx={{ borderRadius: 2 }}
          >
            {addSalaryMutation.isPending ? "Recording..." : "Save Revision"}
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
}
