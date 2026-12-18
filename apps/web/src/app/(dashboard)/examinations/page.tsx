"use client";

import React, { useState } from "react";
import {
  Box,
  Typography,
  Button,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Paper,
  Divider,
  Chip,
  Tabs,
  Tab,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  Autocomplete,
  IconButton,
  Tooltip,
} from "@mui/material";
import {
  Assignment as ExamIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Assessment as ReportIcon,
  Grading as GradingIcon,
  Save as SaveIcon,
  Print as PrintIcon,
} from "@mui/icons-material";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { DataTable, Column } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/ToastProvider";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import {
  ExamDTO,
  StudentReportCardDTO,
  AcademicYearDTO,
  ClassSectionDTO,
  SubjectDTO,
  StudentDTO,
} from "@school-erp/shared-types";

export default function ExaminationsPage() {
  const [activeTab, setActiveTab] = useState(0); // 0: Exams Catalog, 1: Rapid Class Marks Entry, 2: Report Cards
  const [openExamDialog, setOpenExamDialog] = useState(false);
  const [editingExam, setEditingExam] = useState<ExamDTO | null>(null);

  // Exam Schedule Form
  const [examName, setExamName] = useState("");
  const [examTerm, setExamTerm] = useState("Term 1");
  const [examType, setExamType] = useState("MID_TERM");
  const [examWeightage, setExamWeightage] = useState<string>("");
  const [academicYearId, setAcademicYearId] = useState("");

  // Rapid Marks Entry Form
  const [selectedExamId, setSelectedExamId] = useState("");
  const [selectedClassSectionId, setSelectedClassSectionId] = useState("");
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [maxMarks, setMaxMarks] = useState<number>(100);
  const [marksState, setMarksState] = useState<Record<string, number>>({});
  const [isSavingBatch, setIsSavingBatch] = useState(false);

  // Report Card Selection
  const [reportExamId, setReportExamId] = useState("");
  const [reportStudent, setReportStudent] = useState<StudentDTO | null>(null);

  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();

  // Queries
  const { data: yearsRes } = useQuery({
    queryKey: ["academic-years"],
    queryFn: () => apiClient<AcademicYearDTO[]>("/config/academic-years"),
  });

  const { data: classSecRes } = useQuery({
    queryKey: ["class-sections"],
    queryFn: () => apiClient<ClassSectionDTO[]>("/config/class-sections"),
  });

  const { data: subjectsRes } = useQuery({
    queryKey: ["subjects"],
    queryFn: () => apiClient<SubjectDTO[]>("/config/subjects"),
  });

  const { data: examsRes, isLoading: loadingExams } = useQuery({
    queryKey: ["examinations"],
    queryFn: () => apiClient<ExamDTO[]>("/examinations/exams"),
  });

  const years = yearsRes?.data || [];
  const classSections = classSecRes?.data || [];
  const subjects = subjectsRes?.data || [];
  const exams = examsRes?.data || [];

  React.useEffect(() => {
    if (years.length > 0 && !academicYearId) {
      const current = years.find((y) => y.isCurrent) || years[0];
      setAcademicYearId(current.id);
    }
  }, [years, academicYearId]);

  // Query students for selected class section (Tab 1)
  const { data: studentsRes, isLoading: loadingStudents } = useQuery({
    queryKey: ["students-for-marks", selectedClassSectionId],
    queryFn: () =>
      apiClient<StudentDTO[]>(
        `/students?limit=200&classSectionId=${selectedClassSectionId}`
      ),
    enabled: !!selectedClassSectionId,
  });

  const students = studentsRes?.data || [];

  // Independent student directory for Report Cards (Tab 2)
  const { data: allStudentsRes, isLoading: loadingAllStudents } = useQuery({
    queryKey: ["all-students-for-reports"],
    queryFn: () => apiClient<StudentDTO[]>("/students?limit=200"),
    enabled: activeTab === 2,
  });

  const allStudents = allStudentsRes?.data || [];

  // Query existing marks for this exam & subject
  const { data: existingMarksRes } = useQuery({
    queryKey: ["existing-marks", selectedExamId, selectedSubjectId],
    queryFn: () =>
      apiClient<any[]>(`/examinations/results?examId=${selectedExamId}&subjectId=${selectedSubjectId}`),
    enabled: !!selectedExamId && !!selectedSubjectId,
  });

  // Prepopulate marks state & maxMarks when existing marks or students load
  React.useEffect(() => {
    const existing = existingMarksRes?.data || [];
    if (existing.length > 0 && existing[0]?.maxMarks) {
      setMaxMarks(Number(existing[0].maxMarks));
    }
    if (students.length > 0) {
      const map: Record<string, number> = {};
      students.forEach((st) => {
        const found = existing.find((e: any) => e.studentId === st.id);
        map[st.id] = found ? Number(found.marksObtained) : 0;
      });
      setMarksState(map);
    }
  }, [students, existingMarksRes]);

  // Report Card query
  const { data: reportCardRes, isLoading: loadingReport } = useQuery({
    queryKey: ["report-card", reportExamId, reportStudent?.id],
    queryFn: () =>
      apiClient<StudentReportCardDTO>(
        `/examinations/report-card/${reportExamId}/${reportStudent?.id}`
      ),
    enabled: !!reportExamId && !!reportStudent?.id,
  });

  const reportCard = reportCardRes?.data;

  const handleOpenCreateExam = () => {
    setEditingExam(null);
    const currentYear = years.find((y) => y.isCurrent) || years[0];
    setExamName("");
    setExamTerm("Term 1");
    setExamType("MID_TERM");
    setExamWeightage("");
    if (currentYear) setAcademicYearId(currentYear.id);
    setOpenExamDialog(true);
  };

  const handleOpenEditExam = (exam: ExamDTO) => {
    setEditingExam(exam);
    setExamName(exam.name);
    setExamTerm(exam.term || "Term 1");
    setExamType(exam.examType || "MID_TERM");
    setExamWeightage(exam.weightage !== undefined && exam.weightage !== null ? String(exam.weightage) : "");
    setAcademicYearId(exam.academicYearId);
    setOpenExamDialog(true);
  };

  // Create / Update Exam Mutation
  const saveExamMutation = useMutation({
    mutationFn: () => {
      const payload = {
        name: examName,
        academicYearId,
        term: examTerm,
        examType,
        weightage: examWeightage !== "" ? Number(examWeightage) : null,
      };
      return editingExam
        ? apiClient(`/examinations/exams/${editingExam.id}`, {
            method: "PUT",
            body: JSON.stringify(payload),
          })
        : apiClient("/examinations/exams", {
            method: "POST",
            body: JSON.stringify(payload),
          });
    },
    onSuccess: (res: any) => {
      if (!res?.success) {
        showError(res?.error, editingExam ? "Failed to update exam." : "Failed to schedule exam.");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["examinations"] });
      setOpenExamDialog(false);
      setEditingExam(null);
      setExamName("");
      showSuccess(editingExam ? "Exam schedule updated successfully." : "Exam schedule published successfully.");
    },
    onError: (err: any) => {
      showError(err, editingExam ? "Failed to update exam." : "Failed to schedule exam.");
    },
  });

  // Rapid Batch Marks Save (checks res.success & supports updating existing marks via PUT)
  const handleSaveAllMarks = async () => {
    if (!selectedExamId || !selectedSubjectId || students.length === 0) {
      showError({ message: "Please select Exam, Subject, and Class first." });
      return;
    }

    const existing = existingMarksRes?.data || [];
    for (const st of students) {
      const m = Number(marksState[st.id] ?? 0);
      if (m < 0 || m > maxMarks) {
        showError({ message: `Invalid marks for ${st.firstName} ${st.lastName}: ${m} must be between 0 and ${maxMarks}.` });
        return;
      }
    }

    setIsSavingBatch(true);
    let successCount = 0;
    const errorsList: string[] = [];

    try {
      for (const st of students) {
        const marksObtained = marksState[st.id] !== undefined ? Number(marksState[st.id]) : 0;
        const found = existing.find((e: any) => e.studentId === st.id);

        const res = found
          ? await apiClient(`/examinations/marks/${found.id}`, {
              method: "PUT",
              body: JSON.stringify({
                marksObtained,
                maxMarks: Number(maxMarks),
              }),
            })
          : await apiClient("/examinations/marks", {
              method: "POST",
              body: JSON.stringify({
                examId: selectedExamId,
                studentId: st.id,
                subjectId: selectedSubjectId,
                marksObtained,
                maxMarks: Number(maxMarks),
              }),
            });

        if (res.success) {
          successCount++;
        } else {
          const errMsg = typeof res.error === "string" ? res.error : (res.error as any)?.message || "Failed";
          errorsList.push(`${st.firstName} ${st.lastName}: ${errMsg}`);
        }
      }

      queryClient.invalidateQueries({ queryKey: ["existing-marks"] });
      queryClient.invalidateQueries({ queryKey: ["report-card"] });

      if (errorsList.length > 0) {
        showError({ message: `Saved ${successCount} students, ${errorsList.length} failed (${errorsList[0]}).` });
      } else {
        showSuccess(`Successfully saved marks for ${successCount} students!`);
      }
    } catch (err: any) {
      showError(err, "Failed to complete marks saving.");
    } finally {
      setIsSavingBatch(false);
    }
  };

  const columns: Column<ExamDTO>[] = [
    {
      id: "name",
      label: "Exam Title",
      minWidth: 200,
      format: (val, row) => (
        <Box>
          <Typography variant="body2" fontWeight={700}>
            {val}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {row.term || "Annual"} • {row.examType || "GENERAL"}
            {row.weightage ? ` • ${row.weightage}% weightage` : ""}
          </Typography>
        </Box>
      ),
    },
    {
      id: "academicYear",
      label: "Academic Year",
      minWidth: 160,
      format: (_, row) => row.academicYear?.label || row.academicYearId || "-",
    },
    {
      id: "createdAt",
      label: "Scheduled On",
      minWidth: 140,
      format: (val) => (val ? new Date(val).toLocaleDateString("en-IN") : "-"),
    },
    {
      id: "actions",
      label: "Actions",
      align: "right",
      minWidth: 320,
      format: (_, row) => (
        <Box sx={{ display: "flex", gap: 1, justifyContent: "flex-end", alignItems: "center" }}>
          <Tooltip title="Edit Exam Details">
            <IconButton size="small" color="primary" onClick={() => handleOpenEditExam(row)}>
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Button
            size="small"
            variant="contained"
            color="primary"
            startIcon={<GradingIcon />}
            onClick={() => {
              setSelectedExamId(row.id);
              setActiveTab(1);
            }}
          >
            Enter / Edit Marks
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={<ReportIcon />}
            onClick={() => {
              setReportExamId(row.id);
              setActiveTab(2);
            }}
          >
            View Marksheet
          </Button>
        </Box>
      ),
    },
  ];

  return (
    <DashboardLayout>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
        <PageHeader
          title="Examinations & Marksheet Portal"
          subtitle="Streamlined marks entry spreadsheets, automated grading, and instant report cards."
          actionLabel="Schedule New Exam"
          actionIcon={<AddIcon />}
          onAction={handleOpenCreateExam}
        />

        {/* Tab Navigation */}
        <Paper variant="outlined" sx={{ borderRadius: 2 }}>
          <Tabs
            value={activeTab}
            onChange={(_, val) => setActiveTab(val)}
            sx={{ px: 2, borderBottom: 1, borderColor: "divider" }}
          >
            <Tab label="Exams & Schedules" icon={<ExamIcon />} iconPosition="start" sx={{ fontWeight: 600 }} />
            <Tab label="Rapid Marks Entry Spreadsheet" icon={<GradingIcon />} iconPosition="start" sx={{ fontWeight: 600 }} />
            <Tab label="Generate Student Report Card" icon={<ReportIcon />} iconPosition="start" sx={{ fontWeight: 600 }} />
          </Tabs>

          {/* TAB 0: EXAM SCHEDULES */}
          {activeTab === 0 && (
            <Box sx={{ p: 2 }}>
              <DataTable
                columns={columns}
                data={exams}
                loading={loadingExams}
                emptyTitle="No Examinations Scheduled"
                emptyMessage="Create your first exam schedule to begin recording student marks."
                emptyActionLabel="Schedule Exam"
                onEmptyAction={handleOpenCreateExam}
              />
            </Box>
          )}

          {/* TAB 1: RAPID SPREADSHEET MARKS ENTRY */}
          {activeTab === 1 && (
            <Box sx={{ p: 3 }}>
              <Paper variant="outlined" sx={{ p: 2.5, mb: 3, bgcolor: "#f8fafc" }}>
                <Typography variant="subtitle2" fontWeight={800} color="#0f172a" sx={{ mb: 2 }}>
                  1. Select Target Exam, Class Section & Subject
                </Typography>
                <Grid container spacing={2}>
                  {/* Select Exam */}
                  <Grid item xs={12} sm={6} md={3}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Examination</InputLabel>
                      <Select
                        value={selectedExamId}
                        label="Examination"
                        onChange={(e) => setSelectedExamId(e.target.value)}
                      >
                        {exams.map((ex) => (
                          <MenuItem key={ex.id} value={ex.id}>
                            {ex.name} ({ex.term || "Annual"})
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>

                  {/* Select Class Section */}
                  <Grid item xs={12} sm={6} md={3}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Class Section</InputLabel>
                      <Select
                        value={selectedClassSectionId}
                        label="Class Section"
                        onChange={(e) => setSelectedClassSectionId(e.target.value)}
                      >
                        {classSections.map((cs) => (
                          <MenuItem key={cs.id} value={cs.id}>
                            {cs.className} - {cs.section}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>

                  {/* Select Subject */}
                  <Grid item xs={12} sm={6} md={3}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Subject</InputLabel>
                      <Select
                        value={selectedSubjectId}
                        label="Subject"
                        onChange={(e) => setSelectedSubjectId(e.target.value)}
                      >
                        {subjects.map((sub) => (
                          <MenuItem key={sub.id} value={sub.id}>
                            {sub.name} {sub.code ? `(${sub.code})` : ""}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>

                  {/* Max Marks */}
                  <Grid item xs={12} sm={6} md={3}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Max Marks"
                      type="number"
                      inputProps={{ min: 1 }}
                      value={maxMarks}
                      onChange={(e) => setMaxMarks(Math.max(1, Number(e.target.value)))}
                    />
                  </Grid>
                </Grid>
              </Paper>

              {/* Spreadsheet Table of Students */}
              {selectedExamId && selectedClassSectionId && selectedSubjectId ? (
                loadingStudents ? (
                  <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
                    <CircularProgress />
                  </Box>
                ) : students.length === 0 ? (
                  <Box sx={{ textAlign: "center", py: 4 }}>
                    <Typography color="text.secondary">No students enrolled in this class section.</Typography>
                  </Box>
                ) : (
                  <Box>
                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
                      <Box>
                        <Typography variant="h6" fontWeight={700}>
                          Enter / Update Marks ({students.length} Students)
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Use Tab key to move quickly between rows. Existing marks are pre-filled and updated in place.
                        </Typography>
                      </Box>
                      <Button
                        variant="contained"
                        color="primary"
                        startIcon={isSavingBatch ? <CircularProgress size={18} color="inherit" /> : <SaveIcon />}
                        onClick={handleSaveAllMarks}
                        disabled={isSavingBatch}
                        sx={{ px: 3, fontWeight: 700 }}
                      >
                        {isSavingBatch ? "Saving Marks..." : "Save All Marks (1-Click)"}
                      </Button>
                    </Box>

                    <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
                      <Table size="small">
                        <TableHead sx={{ bgcolor: "#f8fafc" }}>
                          <TableRow>
                            <TableCell sx={{ fontWeight: 700, width: 60 }}>#</TableCell>
                            <TableCell sx={{ fontWeight: 700, width: 140 }}>Adm. No</TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>Student Name</TableCell>
                            <TableCell sx={{ fontWeight: 700, width: 180 }}>Marks Obtained (out of {maxMarks})</TableCell>
                            <TableCell sx={{ fontWeight: 700, width: 120 }}>Percentage</TableCell>
                            <TableCell sx={{ fontWeight: 700, width: 100 }}>Grade</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {students.map((st, idx) => {
                            const val = marksState[st.id] !== undefined ? marksState[st.id] : 0;
                            const pct = maxMarks > 0 ? Math.round((val / maxMarks) * 100) : 0;
                            let grade = "F";
                            if (pct >= 90) grade = "A+";
                            else if (pct >= 80) grade = "A";
                            else if (pct >= 70) grade = "B";
                            else if (pct >= 60) grade = "C";

                            return (
                              <TableRow key={st.id} hover>
                                <TableCell>{idx + 1}</TableCell>
                                <TableCell sx={{ fontWeight: 600 }}>{st.admissionNo}</TableCell>
                                <TableCell sx={{ fontWeight: 600 }}>
                                  {st.firstName} {st.lastName}
                                </TableCell>
                                <TableCell>
                                  <TextField
                                    size="small"
                                    type="number"
                                    value={val}
                                    error={val < 0 || val > maxMarks}
                                    onChange={(e) => {
                                      const newVal = Number(e.target.value);
                                      setMarksState((prev) => ({ ...prev, [st.id]: newVal }));
                                    }}
                                    inputProps={{ min: 0, max: maxMarks }}
                                    sx={{ width: 140 }}
                                  />
                                </TableCell>
                                <TableCell sx={{ fontWeight: 600 }}>{pct}%</TableCell>
                                <TableCell>
                                  <Chip
                                    label={grade}
                                    size="small"
                                    color={grade === "F" ? "error" : "success"}
                                    variant="outlined"
                                    sx={{ fontWeight: 700 }}
                                  />
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Box>
                )
              ) : (
                <Box sx={{ textAlign: "center", py: 6, bgcolor: "#f8fafc", borderRadius: 2 }}>
                  <Typography variant="body1" color="text.secondary" fontWeight={500}>
                    Please select an Examination, Class Section, and Subject above to open the rapid marks sheet.
                  </Typography>
                </Box>
              )}
            </Box>
          )}

          {/* TAB 2: GENERATE REPORT CARD */}
          {activeTab === 2 && (
            <Box sx={{ p: 3 }}>
              <Paper variant="outlined" sx={{ p: 2.5, mb: 3, bgcolor: "#f8fafc" }}>
                <Typography variant="subtitle2" fontWeight={800} color="#0f172a" sx={{ mb: 2 }}>
                  Select Exam & Student
                </Typography>
                <Grid container spacing={2} alignItems="center">
                  <Grid item xs={12} sm={6}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Exam</InputLabel>
                      <Select
                        value={reportExamId}
                        label="Exam"
                        onChange={(e) => setReportExamId(e.target.value)}
                      >
                        {exams.map((ex) => (
                          <MenuItem key={ex.id} value={ex.id}>
                            {ex.name} ({ex.term || "Annual"})
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <Autocomplete
                      options={allStudents}
                      loading={loadingAllStudents}
                      getOptionLabel={(opt) => `${opt.firstName} ${opt.lastName} (${opt.admissionNo})`}
                      value={reportStudent}
                      onChange={(_, val) => setReportStudent(val)}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          size="small"
                          label="Select Student (Search by name or admission no)"
                        />
                      )}
                    />
                  </Grid>
                </Grid>
              </Paper>

              {loadingReport && (
                <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
                  <CircularProgress />
                </Box>
              )}

              {reportCard && (
                <Paper variant="outlined" sx={{ p: 3, borderRadius: 2, bgcolor: "#ffffff" }}>
                  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 2 }}>
                    <Box>
                      <Typography variant="h5" fontWeight={800}>
                        {reportCard.student.firstName} {reportCard.student.lastName}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Admission No: {reportCard.student.admissionNo} • Exam: {reportCard.exam.name}
                      </Typography>
                    </Box>
                    <Button
                      variant="outlined"
                      startIcon={<PrintIcon />}
                      onClick={() => window.print()}
                    >
                      Print Marksheet
                    </Button>
                  </Box>

                  <Divider sx={{ my: 2 }} />

                  {/* Summary Metric Cards */}
                  <Grid container spacing={2} sx={{ mb: 3 }}>
                    <Grid item xs={12} sm={4}>
                      <Paper variant="outlined" sx={{ p: 1.5, textAlign: "center", bgcolor: "#f8fafc" }}>
                        <Typography variant="caption" color="text.secondary">Total Marks</Typography>
                        <Typography variant="h5" fontWeight={800}>
                          {reportCard.totalMarksObtained} / {reportCard.totalMaxMarks}
                        </Typography>
                      </Paper>
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <Paper variant="outlined" sx={{ p: 1.5, textAlign: "center", bgcolor: "#f8fafc" }}>
                        <Typography variant="caption" color="text.secondary">Percentage</Typography>
                        <Typography variant="h5" fontWeight={800} color="primary.main">
                          {reportCard.percentage}%
                        </Typography>
                      </Paper>
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <Paper variant="outlined" sx={{ p: 1.5, textAlign: "center", bgcolor: "#f8fafc" }}>
                        <Typography variant="caption" color="text.secondary">Overall Grade</Typography>
                        <Typography variant="h5" fontWeight={800} color="success.main">
                          {reportCard.overallGrade}
                        </Typography>
                      </Paper>
                    </Grid>
                  </Grid>

                  {/* Subject Breakdown Table */}
                  <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
                    <Table size="small">
                      <TableHead sx={{ bgcolor: "#f8fafc" }}>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 700 }}>Subject</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Marks Obtained</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Max Marks</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Grade</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {reportCard.results.map((res: any, idx: number) => (
                          <TableRow key={idx}>
                            <TableCell sx={{ fontWeight: 600 }}>{res.subject?.name || res.subjectId}</TableCell>
                            <TableCell>{res.marksObtained}</TableCell>
                            <TableCell>{res.maxMarks}</TableCell>
                            <TableCell>
                              <Chip label={res.grade || "A"} size="small" color="primary" variant="outlined" />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Paper>
              )}
            </Box>
          )}
        </Paper>

        {/* Create / Edit Exam Dialog */}
        <Dialog open={openExamDialog} onClose={() => setOpenExamDialog(false)} maxWidth="xs" fullWidth>
          <DialogTitle sx={{ fontWeight: 700 }}>
            {editingExam ? "Edit Examination Schedule" : "Schedule New Exam"}
          </DialogTitle>
          <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 2 }}>
            <TextField
              label="Exam Name"
              placeholder="e.g. Mid-Term Examination 2026"
              fullWidth
              value={examName}
              onChange={(e) => setExamName(e.target.value)}
              autoFocus
            />

            <FormControl fullWidth size="small">
              <InputLabel>Academic Year</InputLabel>
              <Select
                value={academicYearId}
                label="Academic Year"
                onChange={(e) => setAcademicYearId(e.target.value)}
              >
                {years.map((y) => (
                  <MenuItem key={y.id} value={y.id}>
                    {y.label} {y.isCurrent ? "(Current)" : ""}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth size="small">
              <InputLabel>Term</InputLabel>
              <Select
                value={examTerm}
                label="Term"
                onChange={(e) => setExamTerm(e.target.value)}
              >
                <MenuItem value="Term 1">Term 1</MenuItem>
                <MenuItem value="Term 2">Term 2</MenuItem>
                <MenuItem value="Term 3">Term 3</MenuItem>
                <MenuItem value="Annual">Annual / Final</MenuItem>
              </Select>
            </FormControl>

            <FormControl fullWidth size="small">
              <InputLabel>Exam Type</InputLabel>
              <Select
                value={examType}
                label="Exam Type"
                onChange={(e) => setExamType(e.target.value)}
              >
                <MenuItem value="UNIT_TEST">Unit Test</MenuItem>
                <MenuItem value="MID_TERM">Mid Term</MenuItem>
                <MenuItem value="FINAL">Final Board / Annual</MenuItem>
                <MenuItem value="OTHER">Other / Quiz</MenuItem>
              </Select>
            </FormControl>

            <TextField
              label="Weightage % (Optional)"
              type="number"
              size="small"
              inputProps={{ min: 0, max: 100 }}
              value={examWeightage}
              onChange={(e) => setExamWeightage(e.target.value)}
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setOpenExamDialog(false)}>Cancel</Button>
            <Button
              variant="contained"
              onClick={() => saveExamMutation.mutate()}
              disabled={!examName || !academicYearId || saveExamMutation.isPending}
            >
              {editingExam ? "Save Changes" : "Publish Schedule"}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </DashboardLayout>
  );
}
