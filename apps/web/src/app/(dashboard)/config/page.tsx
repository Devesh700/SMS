"use client";

import React, { useState, useEffect } from "react";
import {
  Box,
  Tabs,
  Tab,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  FormControlLabel,
  Typography,
  Chip,
  Divider,
} from "@mui/material";
import {
  Add as AddIcon,
  Edit as EditIcon,
  Save as SaveIcon,
  Business as SchoolIcon,
  CalendarMonth as YearIcon,
  Class as ClassIcon,
  MenuBook as SubjectIcon,
} from "@mui/icons-material";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { DataTable, Column } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PageHeader } from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/ToastProvider";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import {
  AcademicYearDTO,
  ClassSectionDTO,
  SubjectDTO,
  SchoolDTO,
  TeacherDTO,
} from "@school-erp/shared-types";

function formatUtcDate(val?: Date | string | null): string {
  if (!val) return "-";
  const d = new Date(val);
  if (isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-IN", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function toInputDateUtc(val?: Date | string | null): string {
  if (!val) return "";
  const d = new Date(val);
  if (isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
}

export default function ConfigPage() {
  const [activeTab, setActiveTab] = useState(0);
  const queryClient = useQueryClient();
  const { showSuccessToast, showErrorToast } = useToast();

  // Queries
  const { data: schoolRes } = useQuery({
    queryKey: ["school-profile"],
    queryFn: () => apiClient<SchoolDTO>("/schools/profile"),
  });

  const { data: yearsRes, isLoading: loadingYears } = useQuery({
    queryKey: ["academic-years"],
    queryFn: () => apiClient<AcademicYearDTO[]>("/config/academic-years"),
  });

  const { data: classSecRes, isLoading: loadingClassSec } = useQuery({
    queryKey: ["class-sections"],
    queryFn: () => apiClient<ClassSectionDTO[]>("/config/class-sections"),
  });

  const { data: subjectsRes, isLoading: loadingSubjects } = useQuery({
    queryKey: ["subjects"],
    queryFn: () => apiClient<SubjectDTO[]>("/config/subjects"),
  });

  const { data: teachersRes } = useQuery({
    queryKey: ["teachers-for-config"],
    queryFn: () => apiClient<TeacherDTO[]>("/teachers?limit=200"),
  });

  const school = schoolRes?.data;
  const academicYears = yearsRes?.data || [];
  const classSections = classSecRes?.data || [];
  const subjects = subjectsRes?.data || [];
  const teachers = teachersRes?.data || [];

  // --- School Profile Form State ---
  const [spName, setSpName] = useState("");
  const [spBoard, setSpBoard] = useState("");
  const [spAffiliationNo, setSpAffiliationNo] = useState("");
  const [spUdiseCode, setSpUdiseCode] = useState("");
  const [spPrincipalName, setSpPrincipalName] = useState("");
  const [spPhone, setSpPhone] = useState("");
  const [spEmail, setSpEmail] = useState("");
  const [spWebsite, setSpWebsite] = useState("");
  const [spAddress, setSpAddress] = useState("");
  const [spCity, setSpCity] = useState("");
  const [spState, setSpState] = useState("");
  const [spPostalCode, setSpPostalCode] = useState("");
  const [spTimezone, setSpTimezone] = useState("Asia/Kolkata");
  const [spAcademicYearStart, setSpAcademicYearStart] = useState<number>(4);
  const [spGstin, setSpGstin] = useState("");
  const [spGstRegistered, setSpGstRegistered] = useState(false);

  useEffect(() => {
    if (school) {
      setSpName(school.name || "");
      setSpBoard(school.board || "");
      setSpAffiliationNo(school.affiliationNo || "");
      setSpUdiseCode(school.udiseCode || "");
      setSpPrincipalName(school.principalName || "");
      setSpPhone(school.phone || "");
      setSpEmail(school.email || "");
      setSpWebsite(school.website || "");
      setSpAddress(school.address || "");
      setSpCity(school.city || "");
      setSpState(school.state || "");
      setSpPostalCode(school.postalCode || "");
      setSpTimezone(school.timezone || "Asia/Kolkata");
      setSpAcademicYearStart(school.academicYearStart || 4);
      setSpGstin(school.gstin || "");
      setSpGstRegistered(Boolean(school.gstRegistered));
    }
  }, [school]);

  const updateSchoolMutation = useMutation({
    mutationFn: () =>
      apiClient("/schools/profile", {
        method: "PUT",
        body: JSON.stringify({
          name: spName,
          board: spBoard || null,
          affiliationNo: spAffiliationNo || null,
          udiseCode: spUdiseCode || null,
          principalName: spPrincipalName || null,
          phone: spPhone || null,
          email: spEmail || null,
          website: spWebsite || null,
          address: spAddress || null,
          city: spCity || null,
          state: spState || null,
          postalCode: spPostalCode || null,
          timezone: spTimezone,
          academicYearStart: Number(spAcademicYearStart) || 4,
          gstin: spGstin || null,
          gstRegistered: spGstRegistered,
        }),
      }),
    onSuccess: (res) => {
      if (!res.success) {
        showErrorToast(res.error, "Failed to update school profile.");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["school-profile"] });
      showSuccessToast("School profile updated successfully.");
    },
    onError: (err: any) => showErrorToast(err, "Failed to update school profile."),
  });

  // --- Academic Year Modal State ---
  const [openYearModal, setOpenYearModal] = useState(false);
  const [editingYear, setEditingYear] = useState<AcademicYearDTO | null>(null);
  const [yrLabel, setYrLabel] = useState("");
  const [yrStart, setYrStart] = useState("");
  const [yrEnd, setYrEnd] = useState("");
  const [yrIsCurrent, setYrIsCurrent] = useState(false);

  const openAddYear = () => {
    setEditingYear(null);
    setYrLabel("");
    setYrStart("");
    setYrEnd("");
    setYrIsCurrent(academicYears.length === 0);
    setOpenYearModal(true);
  };

  const openEditYear = (yr: AcademicYearDTO) => {
    setEditingYear(yr);
    setYrLabel(yr.label || "");
    setYrStart(toInputDateUtc(yr.startDate));
    setYrEnd(toInputDateUtc(yr.endDate));
    setYrIsCurrent(Boolean(yr.isCurrent));
    setOpenYearModal(true);
  };

  const saveYearMutation = useMutation({
    mutationFn: () => {
      const payload = {
        label: yrLabel,
        startDate: new Date(`${yrStart}T00:00:00.000Z`).toISOString(),
        endDate: new Date(`${yrEnd}T23:59:59.999Z`).toISOString(),
        isCurrent: yrIsCurrent,
      };
      return apiClient(editingYear ? `/config/academic-years/${editingYear.id}` : "/config/academic-years", {
        method: editingYear ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
    },
    onSuccess: (res) => {
      if (!res.success) {
        showErrorToast(res.error, "Failed to save academic year.");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["academic-years"] });
      setOpenYearModal(false);
      showSuccessToast(editingYear ? "Academic year updated successfully." : "Academic year created successfully.");
    },
    onError: (err: any) => showErrorToast(err, "Failed to save academic year."),
  });

  // --- Class Section Modal State ---
  const [openClassModal, setOpenClassModal] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassSectionDTO | null>(null);
  const [csClassName, setCsClassName] = useState("");
  const [csSection, setCsSection] = useState("");
  const [csYearId, setCsYearId] = useState("");
  const [csTeacherId, setCsTeacherId] = useState("");

  const openAddClass = () => {
    const defaultYear = academicYears.find((y) => y.isCurrent) || academicYears[0];
    setEditingClass(null);
    setCsClassName("");
    setCsSection("");
    setCsYearId(defaultYear?.id || "");
    setCsTeacherId("");
    setOpenClassModal(true);
  };

  const openEditClass = (cs: ClassSectionDTO) => {
    setEditingClass(cs);
    setCsClassName(cs.className || "");
    setCsSection(cs.section || "");
    setCsYearId(cs.academicYearId || "");
    setCsTeacherId(cs.classTeacherId || "");
    setOpenClassModal(true);
  };

  const saveClassMutation = useMutation({
    mutationFn: () => {
      const payload = {
        className: csClassName,
        section: csSection,
        academicYearId: csYearId,
        classTeacherId: csTeacherId || null,
      };
      return apiClient(editingClass ? `/config/class-sections/${editingClass.id}` : "/config/class-sections", {
        method: editingClass ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
    },
    onSuccess: (res) => {
      if (!res.success) {
        showErrorToast(res.error, "Failed to save class section.");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["class-sections"] });
      queryClient.invalidateQueries({ queryKey: ["teachers"] });
      setOpenClassModal(false);
      showSuccessToast(editingClass ? "Class section updated successfully." : "Class section created successfully.");
    },
    onError: (err: any) => showErrorToast(err, "Failed to save class section."),
  });

  // --- Subject Modal State ---
  const [openSubjectModal, setOpenSubjectModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState<SubjectDTO | null>(null);
  const [subName, setSubName] = useState("");
  const [subCode, setSubCode] = useState("");
  const [subType, setSubType] = useState("CORE");
  const [subDesc, setSubDesc] = useState("");

  const openAddSubject = () => {
    setEditingSubject(null);
    setSubName("");
    setSubCode("");
    setSubType("CORE");
    setSubDesc("");
    setOpenSubjectModal(true);
  };

  const openEditSubject = (sub: SubjectDTO) => {
    setEditingSubject(sub);
    setSubName(sub.name || "");
    setSubCode(sub.code || "");
    setSubType(sub.type || "CORE");
    setSubDesc(sub.description || "");
    setOpenSubjectModal(true);
  };

  const saveSubjectMutation = useMutation({
    mutationFn: () => {
      const payload = {
        name: subName,
        code: subCode || null,
        type: subType,
        description: subDesc || null,
      };
      return apiClient(editingSubject ? `/config/subjects/${editingSubject.id}` : "/config/subjects", {
        method: editingSubject ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
    },
    onSuccess: (res) => {
      if (!res.success) {
        showErrorToast(res.error, "Failed to save subject.");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["subjects"] });
      setOpenSubjectModal(false);
      showSuccessToast(editingSubject ? "Subject updated successfully." : "Subject created successfully.");
    },
    onError: (err: any) => showErrorToast(err, "Failed to save subject."),
  });

  const yearColumns: Column<AcademicYearDTO>[] = [
    { id: "label", label: "Academic Year Label", minWidth: 160, format: (v) => <Typography fontWeight={700}>{v}</Typography> },
    {
      id: "startDate",
      label: "Start Date",
      format: (val) => formatUtcDate(val),
    },
    {
      id: "endDate",
      label: "End Date",
      format: (val) => formatUtcDate(val),
    },
    {
      id: "isCurrent",
      label: "Status",
      format: (val) => <StatusBadge status={val ? "ACTIVE" : "INACTIVE"} />,
    },
    {
      id: "actions",
      label: "Actions",
      align: "right",
      format: (_, row) => (
        <Button size="small" variant="outlined" startIcon={<EditIcon />} onClick={() => openEditYear(row)}>
          Edit
        </Button>
      ),
    },
  ];

  const classSecColumns: Column<ClassSectionDTO>[] = [
    { id: "className", label: "Class Name", minWidth: 150, format: (v) => <Typography fontWeight={700}>{v}</Typography> },
    { id: "section", label: "Section", minWidth: 100 },
    {
      id: "academicYear",
      label: "Academic Year",
      format: (_, row) => row.academicYear?.label || "-",
    },
    {
      id: "classTeacher",
      label: "Class Teacher",
      minWidth: 180,
      format: (_, row) =>
        row.classTeacher ? (
          <Chip
            label={`${row.classTeacher.firstName} ${row.classTeacher.lastName}`}
            color="success"
            size="small"
            variant="outlined"
            sx={{ fontWeight: 600 }}
          />
        ) : (
          <Typography variant="caption" color="text.secondary">Unassigned</Typography>
        ),
    },
    {
      id: "actions",
      label: "Actions",
      align: "right",
      format: (_, row) => (
        <Button size="small" variant="outlined" startIcon={<EditIcon />} onClick={() => openEditClass(row)}>
          Edit
        </Button>
      ),
    },
  ];

  const subjectColumns: Column<SubjectDTO>[] = [
    { id: "name", label: "Subject Name", minWidth: 200, format: (v) => <Typography fontWeight={700}>{v}</Typography> },
    { id: "code", label: "Code", minWidth: 120, format: (val) => (val ? <Chip label={val} size="small" variant="outlined" /> : "-") },
    { id: "type", label: "Type", minWidth: 120, format: (val) => val || "CORE" },
    { id: "description", label: "Description", minWidth: 180, format: (val) => val || "-" },
    {
      id: "actions",
      label: "Actions",
      align: "right",
      format: (_, row) => (
        <Button size="small" variant="outlined" startIcon={<EditIcon />} onClick={() => openEditSubject(row)}>
          Edit
        </Button>
      ),
    },
  ];

  const headerAction =
    activeTab === 1
      ? { label: "Add Academic Year", handler: openAddYear }
      : activeTab === 2
      ? { label: "Add Class & Section", handler: openAddClass }
      : activeTab === 3
      ? { label: "Add Subject", handler: openAddSubject }
      : null;

  return (
    <DashboardLayout>
      <PageHeader
        title="System Master Configuration"
        subtitle="Manage your School Profile, Academic Years, Classes/Sections, Class Teachers, and Subjects."
        breadcrumbs={[{ label: "System Config" }]}
        actionText={headerAction?.label}
        actionIcon={headerAction ? <AddIcon /> : undefined}
        onActionClick={headerAction?.handler}
      />

      <Card sx={{ mb: 3, borderRadius: 3 }} variant="outlined">
        <Tabs
          value={activeTab}
          onChange={(_, val) => setActiveTab(val)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ px: 2, borderBottom: 1, borderColor: "divider" }}
        >
          <Tab icon={<SchoolIcon fontSize="small" />} iconPosition="start" label="School Profile & Info" />
          <Tab icon={<YearIcon fontSize="small" />} iconPosition="start" label="Academic Years" />
          <Tab icon={<ClassIcon fontSize="small" />} iconPosition="start" label="Classes & Sections" />
          <Tab icon={<SubjectIcon fontSize="small" />} iconPosition="start" label="Subjects Master" />
        </Tabs>
        <CardContent sx={{ p: 3 }}>
          {activeTab === 0 && (
            <Box>
              <Typography variant="h6" fontWeight={700} gutterBottom>
                Institution Profile, Affiliation & Tax Details
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                These details appear on student ID cards, official fee receipts, GST invoices, and report cards. School Code is permanent and cannot be modified.
              </Typography>
              <Grid container spacing={2.5}>
                <Grid item xs={12} sm={6} md={4}>
                  <TextField label="School Name *" fullWidth size="small" value={spName} onChange={(e) => setSpName(e.target.value)} />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <TextField
                    label="School Code (Immutable)"
                    fullWidth
                    size="small"
                    value={school?.code || ""}
                    disabled
                    helperText="Permanent tenant login code"
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <TextField label="Education Board (CBSE/ICSE/State)" fullWidth size="small" value={spBoard} onChange={(e) => setSpBoard(e.target.value)} />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <TextField label="Affiliation Number" fullWidth size="small" value={spAffiliationNo} onChange={(e) => setSpAffiliationNo(e.target.value)} />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <TextField label="UDISE Code" fullWidth size="small" value={spUdiseCode} onChange={(e) => setSpUdiseCode(e.target.value)} />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <TextField label="Principal Name" fullWidth size="small" value={spPrincipalName} onChange={(e) => setSpPrincipalName(e.target.value)} />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <TextField label="Official Phone" fullWidth size="small" value={spPhone} onChange={(e) => setSpPhone(e.target.value)} />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <TextField label="Official Email" type="email" fullWidth size="small" value={spEmail} onChange={(e) => setSpEmail(e.target.value)} />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <TextField label="Website" fullWidth size="small" value={spWebsite} onChange={(e) => setSpWebsite(e.target.value)} />
                </Grid>
                <Grid item xs={12}>
                  <TextField label="Street Address" fullWidth size="small" value={spAddress} onChange={(e) => setSpAddress(e.target.value)} />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField label="City" fullWidth size="small" value={spCity} onChange={(e) => setSpCity(e.target.value)} />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField label="State" fullWidth size="small" value={spState} onChange={(e) => setSpState(e.target.value)} />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField label="Postal / PIN Code" fullWidth size="small" value={spPostalCode} onChange={(e) => setSpPostalCode(e.target.value)} />
                </Grid>
                <Grid item xs={12}>
                  <Divider sx={{ my: 1 }} />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField label="Timezone" fullWidth size="small" value={spTimezone} onChange={(e) => setSpTimezone(e.target.value)} />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField
                    label="Academic Year Start Month (1-12)"
                    type="number"
                    fullWidth
                    size="small"
                    value={spAcademicYearStart}
                    onChange={(e) => setSpAcademicYearStart(Number(e.target.value))}
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField label="GSTIN" fullWidth size="small" value={spGstin} onChange={(e) => setSpGstin(e.target.value.toUpperCase())} />
                </Grid>
                <Grid item xs={12}>
                  <FormControlLabel
                    control={<Switch checked={spGstRegistered} onChange={(e) => setSpGstRegistered(e.target.checked)} />}
                    label="School is GST Registered (enables CGST/SGST tax breakdown on fee receipts)"
                  />
                </Grid>
              </Grid>
              <Box sx={{ mt: 3, display: "flex", justifyContent: "flex-end" }}>
                <Button
                  variant="contained"
                  startIcon={<SaveIcon />}
                  disabled={!spName || updateSchoolMutation.isPending}
                  onClick={() => updateSchoolMutation.mutate()}
                >
                  {updateSchoolMutation.isPending ? "Saving..." : "Save School Profile"}
                </Button>
              </Box>
            </Box>
          )}

          {activeTab === 1 && (
            <DataTable
              columns={yearColumns}
              data={academicYears}
              loading={loadingYears}
              emptyTitle="No Academic Years Defined"
              emptyMessage="No academic years defined yet. Click 'Add Academic Year' to configure one."
              emptyActionText="Add Academic Year"
              onEmptyAction={openAddYear}
            />
          )}
          {activeTab === 2 && (
            <DataTable
              columns={classSecColumns}
              data={classSections}
              loading={loadingClassSec}
              emptyTitle="No Classes or Sections Configured"
              emptyMessage="No class or section master records found. Click 'Add Class & Section' to create one."
              emptyActionText="Add Class & Section"
              onEmptyAction={openAddClass}
            />
          )}
          {activeTab === 3 && (
            <DataTable
              columns={subjectColumns}
              data={subjects}
              loading={loadingSubjects}
              emptyTitle="No Subjects in Catalog"
              emptyMessage="No subject master records found. Click 'Add Subject' to create one."
              emptyActionText="Add Subject"
              onEmptyAction={openAddSubject}
            />
          )}
        </CardContent>
      </Card>

      {/* Academic Year Add/Edit Modal */}
      <Dialog open={openYearModal} onClose={() => setOpenYearModal(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 600 }}>
          {editingYear ? "Edit Academic Year" : "Create Academic Year"}
        </DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 2 }}>
          <TextField
            label="Year Label (e.g. 2026-2027) *"
            size="small"
            fullWidth
            value={yrLabel}
            onChange={(e) => setYrLabel(e.target.value)}
          />
          <TextField
            label="Start Date *"
            type="date"
            size="small"
            fullWidth
            InputLabelProps={{ shrink: true }}
            value={yrStart}
            onChange={(e) => setYrStart(e.target.value)}
          />
          <TextField
            label="End Date *"
            type="date"
            size="small"
            fullWidth
            InputLabelProps={{ shrink: true }}
            value={yrEnd}
            onChange={(e) => setYrEnd(e.target.value)}
          />
          <FormControlLabel
            control={<Switch checked={yrIsCurrent} onChange={(e) => setYrIsCurrent(e.target.checked)} />}
            label="Set as Current Active Academic Year"
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setOpenYearModal(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!yrLabel || !yrStart || !yrEnd || saveYearMutation.isPending}
            onClick={() => saveYearMutation.mutate()}
          >
            {saveYearMutation.isPending ? "Saving..." : "Save Academic Year"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Class & Section Add/Edit Modal */}
      <Dialog open={openClassModal} onClose={() => setOpenClassModal(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 600 }}>
          {editingClass ? "Edit Class & Section" : "Create Class & Section"}
        </DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 2 }}>
          <TextField
            label="Class / Grade Name (e.g. Class 10) *"
            size="small"
            fullWidth
            value={csClassName}
            onChange={(e) => setCsClassName(e.target.value)}
          />
          <TextField
            label="Section (e.g. A) *"
            size="small"
            fullWidth
            value={csSection}
            onChange={(e) => setCsSection(e.target.value)}
          />
          <FormControl fullWidth size="small">
            <InputLabel>Academic Year *</InputLabel>
            <Select value={csYearId} label="Academic Year *" onChange={(e) => setCsYearId(e.target.value)}>
              {academicYears.map((y) => (
                <MenuItem key={y.id} value={y.id}>
                  {y.label} {y.isCurrent ? "(Current)" : ""}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl fullWidth size="small">
            <InputLabel>Assigned Class Teacher (Optional)</InputLabel>
            <Select
              value={csTeacherId}
              label="Assigned Class Teacher (Optional)"
              onChange={(e) => setCsTeacherId(e.target.value)}
            >
              <MenuItem value="">Unassigned</MenuItem>
              {teachers.map((t) => (
                <MenuItem key={t.id} value={t.id}>
                  {t.firstName} {t.lastName} ({t.employeeId || "No Emp ID"})
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setOpenClassModal(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!csClassName || !csSection || !csYearId || saveClassMutation.isPending}
            onClick={() => saveClassMutation.mutate()}
          >
            {saveClassMutation.isPending ? "Saving..." : "Save Class Section"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Subject Add/Edit Modal */}
      <Dialog open={openSubjectModal} onClose={() => setOpenSubjectModal(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 600 }}>
          {editingSubject ? "Edit Subject" : "Create Master Subject"}
        </DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 2 }}>
          <TextField
            label="Subject Name (e.g. Mathematics) *"
            size="small"
            fullWidth
            value={subName}
            onChange={(e) => setSubName(e.target.value)}
          />
          <TextField
            label="Subject Code (e.g. MATH101)"
            size="small"
            fullWidth
            value={subCode}
            onChange={(e) => setSubCode(e.target.value.toUpperCase())}
          />
          <FormControl fullWidth size="small">
            <InputLabel>Subject Type</InputLabel>
            <Select value={subType} label="Subject Type" onChange={(e) => setSubType(e.target.value)}>
              <MenuItem value="CORE">Core Subject</MenuItem>
              <MenuItem value="ELECTIVE">Elective / Optional</MenuItem>
              <MenuItem value="LAB">Practical / Lab</MenuItem>
              <MenuItem value="CO_CURRICULAR">Co-Curricular</MenuItem>
            </Select>
          </FormControl>
          <TextField
            label="Description (Optional)"
            size="small"
            fullWidth
            multiline
            rows={2}
            value={subDesc}
            onChange={(e) => setSubDesc(e.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setOpenSubjectModal(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!subName || saveSubjectMutation.isPending}
            onClick={() => saveSubjectMutation.mutate()}
          >
            {saveSubjectMutation.isPending ? "Saving..." : "Save Subject"}
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
}

