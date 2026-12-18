"use client";

import React, { useState, useEffect, useMemo } from "react";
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
  ToggleButton,
  ToggleButtonGroup,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Tabs,
  Tab,
  CircularProgress,
  Tooltip,
  Alert,
} from "@mui/material";
import {
  CheckCircle as PresentIcon,
  Cancel as AbsentIcon,
  AccessTime as LateIcon,
  DoneAll as MarkAllIcon,
  Save as SaveIcon,
  FlashOn as FastIcon,
  Star as ClassTeacherIcon,
  AdminPanelSettings as AdminIcon,
  School as TeacherRosterIcon,
  Group as StudentGroupIcon,
  Analytics as AnalyticsIcon,
} from "@mui/icons-material";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/ToastProvider";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import {
  StudentDTO,
  AttendanceStatus,
  AttendanceSummaryDTO,
  ClassSectionDTO,
  TeacherDTO,
} from "@school-erp/shared-types";

export default function AttendancePage() {
  const { showSuccess, showError } = useToast();
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [selectedSectionId, setSelectedSectionId] = useState<string>("");
  const [teacherSearch, setTeacherSearch] = useState<string>("");
  const [attendanceState, setAttendanceState] = useState<Record<string, AttendanceStatus>>({});
  const [teacherAttendanceState, setTeacherAttendanceState] = useState<Record<string, AttendanceStatus>>({});
  const [activeTab, setActiveTab] = useState(0);

  const queryClient = useQueryClient();

  // 1. Fetch Class Teacher vs Admin role context
  const { data: myClassRes } = useQuery({
    queryKey: ["my-class-context"],
    queryFn: () =>
      apiClient<{
        isTeacher: boolean;
        teacherId: string | null;
        teacherName: string | null;
        assignedSectionIds: string[];
        sections: (ClassSectionDTO & { classTeacher?: TeacherDTO })[];
      }>("/attendance/my-class"),
  });

  const myClassContext = myClassRes?.data;
  const isTeacher = myClassContext?.isTeacher;
  const assignedSectionIds = useMemo(
    () => myClassContext?.assignedSectionIds ?? [],
    [myClassContext?.assignedSectionIds]
  );

  // 2. Class Sections list
  const { data: classSecRes } = useQuery({
    queryKey: ["class-sections"],
    queryFn: () => apiClient<ClassSectionDTO[]>("/config/class-sections"),
  });

  const classSections = useMemo(() => classSecRes?.data ?? [], [classSecRes?.data]);

  // Auto-select Class Representative section if teacher, else first section
  useEffect(() => {
    if (classSections.length > 0 && !selectedClassId) {
      if (isTeacher && assignedSectionIds.length > 0) {
        const mySec = classSections.find((c) => assignedSectionIds.includes(c.id));
        if (mySec) {
          setSelectedClassId(mySec.id);
          setSelectedSectionId(mySec.section);
          return;
        }
      }
      setSelectedClassId(classSections[0].id);
      setSelectedSectionId(classSections[0].section);
    }
  }, [classSections, selectedClassId, isTeacher, assignedSectionIds]);

  // 3. Students for selected class section
  const { data: studentsRes, isLoading: loadingStudents } = useQuery({
    queryKey: ["students-attendance", selectedClassId],
    queryFn: () =>
      apiClient<StudentDTO[]>(
        `/students?limit=200${selectedClassId ? `&classSectionId=${selectedClassId}` : ""}`
      ),
    enabled: Boolean(selectedClassId),
  });

  // 4. Teachers list for Staff Attendance Tab
  const { data: teachersRes, isLoading: loadingTeachers } = useQuery({
    queryKey: ["teachers-all", teacherSearch],
    queryFn: () =>
      apiClient<TeacherDTO[]>(
        `/teachers?limit=200${teacherSearch ? `&search=${encodeURIComponent(teacherSearch)}` : ""}`
      ),
  });

  // 5. Existing attendance records for selectedDate
  const { data: existingAttRes } = useQuery({
    queryKey: ["attendance-records", selectedDate, selectedClassId],
    queryFn: () => apiClient<any[]>(`/attendance?date=${selectedDate}`),
  });

  const { data: summaryRes } = useQuery({
    queryKey: ["attendance-summary", selectedDate, selectedClassId],
    queryFn: () =>
      apiClient<AttendanceSummaryDTO>(
        `/attendance/summary?date=${selectedDate}${selectedClassId ? `&classId=${selectedClassId}` : ""}`
      ),
  });

  const students = useMemo(() => studentsRes?.data ?? [], [studentsRes?.data]);
  const teachers = useMemo(() => teachersRes?.data ?? [], [teachersRes?.data]);
  const existingAtt = useMemo(() => existingAttRes?.data ?? [], [existingAttRes?.data]);
  const summary = summaryRes?.data;

  // Initialize student attendance state (pre-filling saved records for the date)
  useEffect(() => {
    if (students.length > 0) {
      const initial: Record<string, AttendanceStatus> = {};
      students.forEach((s) => {
        const saved = existingAtt.find((r: any) => r.studentId === s.id);
        initial[s.id] = saved?.status || AttendanceStatus.PRESENT;
      });
      setAttendanceState(initial);
    } else {
      setAttendanceState((prev) => (Object.keys(prev).length === 0 ? prev : {}));
    }
  }, [students, existingAtt]);

  // Initialize teacher attendance state (pre-filling saved records for the date)
  useEffect(() => {
    if (teachers.length > 0) {
      const initial: Record<string, AttendanceStatus> = {};
      teachers.forEach((t) => {
        const saved = existingAtt.find((r: any) => r.teacherId === t.id);
        initial[t.id] = saved?.status || AttendanceStatus.PRESENT;
      });
      setTeacherAttendanceState(initial);
    } else {
      setTeacherAttendanceState((prev) => (Object.keys(prev).length === 0 ? prev : {}));
    }
  }, [teachers, existingAtt]);

  const handleStudentStatusChange = (studentId: string, status: AttendanceStatus | null) => {
    if (status) {
      setAttendanceState((prev) => ({ ...prev, [studentId]: status }));
    }
  };

  const handleTeacherStatusChange = (teacherId: string, status: AttendanceStatus | null) => {
    if (status) {
      setTeacherAttendanceState((prev) => ({ ...prev, [teacherId]: status }));
    }
  };

  const handleMarkAllStudentsPresent = () => {
    const updated: Record<string, AttendanceStatus> = {};
    students.forEach((s) => {
      updated[s.id] = AttendanceStatus.PRESENT;
    });
    setAttendanceState(updated);
  };

  const handleMarkAllTeachersPresent = () => {
    const updated: Record<string, AttendanceStatus> = {};
    teachers.forEach((t) => {
      updated[t.id] = AttendanceStatus.PRESENT;
    });
    setTeacherAttendanceState(updated);
  };

  // Student Bulk Attendance Mutation
  const bulkStudentMutation = useMutation({
    mutationFn: (customState?: Record<string, AttendanceStatus>) => {
      const stateToSave = customState || attendanceState;
      const records = Object.entries(stateToSave).map(([studentId, status]) => ({
        studentId,
        status,
      }));
      return apiClient("/attendance/bulk", {
        method: "POST",
        body: JSON.stringify({
          date: selectedDate,
          classId: selectedClassId,
          sectionId: selectedSectionId,
          records,
        }),
      });
    },
    onSuccess: (res) => {
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: ["attendance-summary"] });
        queryClient.invalidateQueries({ queryKey: ["attendance-records"] });
        showSuccess("Class student attendance saved successfully!");
      } else {
        showError(res.error, "Failed to save student attendance");
      }
    },
    onError: (err) => showError(err, "Failed to save student attendance"),
  });

  // 1-Click "Mark All Present & Save"
  const handleMarkAllPresentAndSave = () => {
    const updated: Record<string, AttendanceStatus> = {};
    students.forEach((s) => {
      updated[s.id] = AttendanceStatus.PRESENT;
    });
    setAttendanceState(updated);
    bulkStudentMutation.mutate(updated);
  };

  // Teacher Bulk Attendance Mutation (Feeds into Payroll loss-of-pay deductions)
  const bulkTeacherMutation = useMutation({
    mutationFn: () => {
      const records = Object.entries(teacherAttendanceState).map(([teacherId, status]) => ({
        teacherId,
        status,
        leaveType: status === AttendanceStatus.LEAVE ? "PAID" : status === AttendanceStatus.ABSENT ? "UNPAID" : null,
      }));
      return apiClient("/attendance/teachers", {
        method: "POST",
        body: JSON.stringify({
          date: selectedDate,
          records,
        }),
      });
    },
    onSuccess: (res) => {
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: ["payrolls"] });
        queryClient.invalidateQueries({ queryKey: ["attendance-records"] });
        showSuccess("Staff & Faculty daily attendance saved. Payroll records updated.");
      } else {
        showError(res.error, "Failed to save staff attendance");
      }
    },
    onError: (err) => showError(err, "Failed to save staff attendance"),
  });

  const studentAbsentCount = Object.values(attendanceState).filter((s) => s === AttendanceStatus.ABSENT).length;
  const studentPresentCount = Object.values(attendanceState).filter((s) => s === AttendanceStatus.PRESENT).length;
  const studentLateCount = Object.values(attendanceState).filter((s) => s === AttendanceStatus.LATE).length;

  const currentClassSection = classSections.find((c) => c.id === selectedClassId);
  const isMyAssignedClass = assignedSectionIds.includes(selectedClassId);

  return (
    <DashboardLayout>
      <PageHeader
        title="Attendance Management"
        subtitle="Class representative teacher roll-calls, staff daily attendance, and loss-of-pay payroll audit."
        breadcrumbs={[{ label: "Attendance" }]}
        actionLabel={
          activeTab === 0
            ? bulkStudentMutation.isPending ? "Saving..." : "Save Class Roll Call"
            : bulkTeacherMutation.isPending ? "Saving..." : "Save Staff Attendance"
        }
        actionIcon={<SaveIcon />}
        onAction={() => {
          if (activeTab === 0) bulkStudentMutation.mutate();
          else bulkTeacherMutation.mutate();
        }}
      />

      {/* Role Banner: Class Representative Teacher vs Admin Control */}
      {isTeacher && isMyAssignedClass && (
        <Alert
          severity="success"
          icon={<ClassTeacherIcon />}
          sx={{ mb: 3, borderRadius: 2.5, fontWeight: 600 }}
        >
          <strong>Class Representative Teacher Active:</strong> You are the designated class teacher for{" "}
          <strong>Class {currentClassSection?.className} - Section {currentClassSection?.section}</strong>. Your assigned section is auto-loaded for morning roll call.
        </Alert>
      )}

      {!isTeacher && (
        <Alert
          severity="info"
          icon={<AdminIcon />}
          sx={{ mb: 3, borderRadius: 2.5, fontWeight: 600 }}
        >
          <strong>Administrator Control Active:</strong> You have full administrative control to mark, override, and audit attendance across all school class sections and faculty members.
        </Alert>
      )}

      {/* Control Bar */}
      <Card variant="outlined" sx={{ mb: 3, borderRadius: 3 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={4} md={3}>
              <TextField
                fullWidth
                size="small"
                label="Attendance Date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>

            {activeTab === 0 && (
              <Grid item xs={12} sm={4} md={3}>
                <FormControl fullWidth size="small">
                  <InputLabel>Class Section</InputLabel>
                  <Select
                    value={selectedClassId}
                    label="Class Section"
                    onChange={(e) => {
                      setSelectedClassId(e.target.value);
                      const cs = classSections.find((c) => c.id === e.target.value);
                      if (cs) setSelectedSectionId(cs.section);
                    }}
                  >
                    {classSections.map((cs) => {
                      const isAssigned = assignedSectionIds.includes(cs.id);
                      return (
                        <MenuItem key={cs.id} value={cs.id}>
                          {cs.className} - Section {cs.section} {isAssigned ? "⭐ (Your Class)" : ""}
                        </MenuItem>
                      );
                    })}
                  </Select>
                </FormControl>
              </Grid>
            )}

            <Grid item xs={12} sm={4} md={activeTab === 0 ? 6 : 9} sx={{ display: "flex", gap: 1.5, justifyContent: "flex-end", flexWrap: "wrap" }}>
              {activeTab === 0 ? (
                <>
                  <Button
                    variant="outlined"
                    startIcon={<MarkAllIcon />}
                    onClick={handleMarkAllStudentsPresent}
                    disabled={students.length === 0}
                    sx={{ borderRadius: 2, textTransform: "none", fontWeight: 600 }}
                  >
                    Mark All Present
                  </Button>
                  <Button
                    variant="contained"
                    color="success"
                    startIcon={<FastIcon />}
                    onClick={handleMarkAllPresentAndSave}
                    disabled={students.length === 0 || bulkStudentMutation.isPending}
                    sx={{ borderRadius: 2, textTransform: "none", fontWeight: 700 }}
                  >
                    Mark All Present & Save (1-Click)
                  </Button>
                </>
              ) : (
                <Button
                  variant="outlined"
                  startIcon={<MarkAllIcon />}
                  onClick={handleMarkAllTeachersPresent}
                  disabled={teachers.length === 0}
                  sx={{ borderRadius: 2, textTransform: "none", fontWeight: 600 }}
                >
                  Mark All Faculty Present
                </Button>
              )}
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      <Card variant="outlined" sx={{ borderRadius: 3, mb: 3 }}>
        <Tabs
          value={activeTab}
          onChange={(_, val) => setActiveTab(val)}
          sx={{ px: 2, borderBottom: 1, borderColor: "divider" }}
        >
          <Tab
            icon={<StudentGroupIcon fontSize="small" />}
            iconPosition="start"
            label={`Class Student Roll Call (${students.length})`}
            sx={{ fontWeight: 700 }}
          />
          <Tab
            icon={<TeacherRosterIcon fontSize="small" />}
            iconPosition="start"
            label={`Staff & Faculty Attendance (${teachers.length})`}
            sx={{ fontWeight: 700 }}
          />
          <Tab
            icon={<AnalyticsIcon fontSize="small" />}
            iconPosition="start"
            label="Attendance Analytics"
            sx={{ fontWeight: 700 }}
          />
        </Tabs>

        <CardContent sx={{ p: 3 }}>
          {/* TAB 0: Student Roll Call */}
          {activeTab === 0 && (
            <>
              {loadingStudents ? (
                <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
                  <CircularProgress />
                </Box>
              ) : students.length === 0 ? (
                <EmptyState
                  title="No Students to Mark"
                  description="There are no active student profiles enrolled for the selected class section."
                />
              ) : (
                <>
                  <Box sx={{ display: "flex", gap: 1.5, mb: 2.5, flexWrap: "wrap", alignItems: "center" }}>
                    <Chip label={`Present: ${studentPresentCount}`} color="success" size="small" icon={<PresentIcon />} sx={{ fontWeight: 700 }} />
                    <Chip label={`Absent: ${studentAbsentCount}`} color="error" size="small" icon={<AbsentIcon />} sx={{ fontWeight: 700 }} />
                    <Chip label={`Late: ${studentLateCount}`} color="warning" size="small" icon={<LateIcon />} sx={{ fontWeight: 700 }} />
                    <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                      Tap status buttons to toggle student attendance.
                    </Typography>
                  </Box>

                  <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
                    <Table size="small">
                      <TableHead sx={{ bgcolor: "#f8fafc" }}>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 700, width: 60 }}>#</TableCell>
                          <TableCell sx={{ fontWeight: 700, width: 140 }}>Admission No</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Student Name</TableCell>
                          <TableCell align="center" sx={{ fontWeight: 700, width: 340 }}>
                            Attendance Status
                          </TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {students.map((student, idx) => (
                          <TableRow key={student.id} hover>
                            <TableCell>{idx + 1}</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>{student.admissionNo}</TableCell>
                            <TableCell sx={{ fontWeight: 600, color: "#0f172a" }}>
                              {student.firstName} {student.lastName}
                            </TableCell>
                            <TableCell align="center">
                              <ToggleButtonGroup
                                size="small"
                                exclusive
                                value={attendanceState[student.id] || AttendanceStatus.PRESENT}
                                onChange={(_, status) => handleStudentStatusChange(student.id, status)}
                              >
                                <ToggleButton value={AttendanceStatus.PRESENT} color="success" sx={{ px: 1.5, py: 0.5 }}>
                                  <PresentIcon fontSize="small" sx={{ mr: 0.5 }} /> Present
                                </ToggleButton>
                                <ToggleButton value={AttendanceStatus.ABSENT} color="error" sx={{ px: 1.5, py: 0.5 }}>
                                  <AbsentIcon fontSize="small" sx={{ mr: 0.5 }} /> Absent
                                </ToggleButton>
                                <ToggleButton value={AttendanceStatus.LATE} color="warning" sx={{ px: 1.5, py: 0.5 }}>
                                  <LateIcon fontSize="small" sx={{ mr: 0.5 }} /> Late
                                </ToggleButton>
                                <ToggleButton value={AttendanceStatus.LEAVE} color="info" sx={{ px: 1.5, py: 0.5 }}>
                                  Leave
                                </ToggleButton>
                              </ToggleButtonGroup>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>

                  <Box sx={{ mt: 3, display: "flex", justifyContent: "flex-end" }}>
                    <Button
                      variant="contained"
                      color="primary"
                      size="large"
                      startIcon={<SaveIcon />}
                      onClick={() => bulkStudentMutation.mutate()}
                      disabled={bulkStudentMutation.isPending}
                      sx={{ px: 4, fontWeight: 700 }}
                    >
                      {bulkStudentMutation.isPending ? "Saving..." : "Save Class Roll Call"}
                    </Button>
                  </Box>
                </>
              )}
            </>
          )}

          {/* TAB 1: Staff & Faculty Attendance Roster */}
          {activeTab === 1 && (
            <>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, mb: 2, flexWrap: "wrap" }}>
                <Typography variant="body2" color="text.secondary">
                  Mark faculty daily attendance. Teachers marked with <strong>Unpaid (LOP)</strong> will automatically trigger <strong>Loss of Pay</strong> deductions in monthly payroll processing.
                </Typography>
                <TextField
                  size="small"
                  label="Filter Staff"
                  placeholder="Name, Emp ID, department..."
                  value={teacherSearch}
                  onChange={(e) => setTeacherSearch(e.target.value)}
                  sx={{ minWidth: 260 }}
                />
              </Box>
              {loadingTeachers ? (
                <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
                  <CircularProgress />
                </Box>
              ) : teachers.length === 0 ? (
                <EmptyState
                  title="No Faculty Members Registered"
                  description="Register teaching staff in the Teachers directory to mark daily staff attendance."
                />
              ) : (
                <>
                  <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
                    <Table size="small">
                      <TableHead sx={{ bgcolor: "#f8fafc" }}>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 700, width: 60 }}>#</TableCell>
                          <TableCell sx={{ fontWeight: 700, width: 140 }}>Emp ID</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Faculty Staff Name</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Department</TableCell>
                          <TableCell align="center" sx={{ fontWeight: 700, width: 380 }}>
                            Daily Attendance Status
                          </TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {teachers.map((teacher, idx) => (
                          <TableRow key={teacher.id} hover>
                            <TableCell>{idx + 1}</TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>{teacher.employeeId || "Not Assigned"}</TableCell>
                            <TableCell sx={{ fontWeight: 700, color: "#0f172a" }}>
                              {teacher.firstName} {teacher.lastName}
                            </TableCell>
                            <TableCell>{teacher.department || "Unassigned"}</TableCell>
                            <TableCell align="center">
                              <ToggleButtonGroup
                                size="small"
                                exclusive
                                value={teacherAttendanceState[teacher.id] || AttendanceStatus.PRESENT}
                                onChange={(_, status) => handleTeacherStatusChange(teacher.id, status)}
                              >
                                <ToggleButton value={AttendanceStatus.PRESENT} color="success" sx={{ px: 1.5, py: 0.5 }}>
                                  <PresentIcon fontSize="small" sx={{ mr: 0.5 }} /> Present
                                </ToggleButton>
                                <ToggleButton value={AttendanceStatus.LEAVE} color="info" sx={{ px: 1.5, py: 0.5 }}>
                                  Paid Leave
                                </ToggleButton>
                                <ToggleButton value={AttendanceStatus.ABSENT} color="error" sx={{ px: 1.5, py: 0.5 }}>
                                  <AbsentIcon fontSize="small" sx={{ mr: 0.5 }} /> Unpaid (LOP)
                                </ToggleButton>
                                <ToggleButton value={AttendanceStatus.HALF_DAY} color="warning" sx={{ px: 1.5, py: 0.5 }}>
                                  Half Day
                                </ToggleButton>
                              </ToggleButtonGroup>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>

                  <Box sx={{ mt: 3, display: "flex", justifyContent: "flex-end" }}>
                    <Button
                      variant="contained"
                      color="primary"
                      size="large"
                      startIcon={<SaveIcon />}
                      onClick={() => bulkTeacherMutation.mutate()}
                      disabled={bulkTeacherMutation.isPending}
                      sx={{ px: 4, fontWeight: 700 }}
                    >
                      {bulkTeacherMutation.isPending ? "Saving..." : "Save Staff Attendance"}
                    </Button>
                  </Box>
                </>
              )}
            </>
          )}

          {/* TAB 2: Attendance Analytics */}
          {activeTab === 2 && (
            <Grid container spacing={3}>
              <Grid item xs={12} sm={6} md={3}>
                <Paper sx={{ p: 3, textAlign: "center", bgcolor: "#ecfdf5", border: "1px solid #a7f3d0", borderRadius: 3 }}>
                  <Typography variant="h3" color="success.dark" sx={{ fontWeight: 800 }}>
                    {summary?.attendancePercentage || 0}%
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Overall Attendance Percentage
                  </Typography>
                </Paper>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Paper sx={{ p: 3, textAlign: "center", bgcolor: "#fef2f2", border: "1px solid #fecaca", borderRadius: 3 }}>
                  <Typography variant="h3" color="error.dark" sx={{ fontWeight: 800 }}>
                    {summary?.absent || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Absentees Today
                  </Typography>
                </Paper>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Paper sx={{ p: 3, textAlign: "center", bgcolor: "#fffbeb", border: "1px solid #fef3c7", borderRadius: 3 }}>
                  <Typography variant="h3" color="warning.dark" sx={{ fontWeight: 800 }}>
                    {summary?.late || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Late Arrivals
                  </Typography>
                </Paper>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Paper sx={{ p: 3, textAlign: "center", bgcolor: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 3 }}>
                  <Typography variant="h3" color="primary.dark" sx={{ fontWeight: 800 }}>
                    {summary?.total || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Enrolled Class Strength
                  </Typography>
                </Paper>
              </Grid>
            </Grid>
          )}
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
