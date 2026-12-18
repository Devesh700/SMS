"use client";

import React, { useState } from "react";
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Chip,
  Paper,
  Divider,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton,
  Tooltip,
} from "@mui/material";
import {
  Book as CourseIcon,
  Class as ClassIcon,
  Person as TeacherIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
} from "@mui/icons-material";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { DataTable, Column } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import {
  ClassSubjectMappingDTO,
  ClassSectionDTO,
  SubjectDTO,
  TeacherDTO,
} from "@school-erp/shared-types";

export default function CoursesPage() {
  const { showSuccess, showError } = useToast();
  const queryClient = useQueryClient();

  const [openModal, setOpenModal] = useState(false);
  const [editingMapping, setEditingMapping] = useState<ClassSubjectMappingDTO | null>(null);
  const [deletingMapping, setDeletingMapping] = useState<ClassSubjectMappingDTO | null>(null);

  const [classId, setClassId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [teacherId, setTeacherId] = useState("");

  const { data: catalogRes, isLoading } = useQuery({
    queryKey: ["courses-catalog"],
    queryFn: () => apiClient<ClassSubjectMappingDTO[]>("/courses/catalog"),
  });

  const { data: classSecRes } = useQuery({
    queryKey: ["class-sections"],
    queryFn: () => apiClient<ClassSectionDTO[]>("/config/class-sections"),
  });

  const { data: subjectsRes } = useQuery({
    queryKey: ["subjects"],
    queryFn: () => apiClient<SubjectDTO[]>("/config/subjects"),
  });

  const { data: teachersRes } = useQuery({
    queryKey: ["teachers-for-courses"],
    queryFn: () => apiClient<TeacherDTO[]>("/teachers?limit=200"),
  });

  const catalog = Array.isArray(catalogRes?.data) ? catalogRes!.data : [];
  const classSections = classSecRes?.data || [];
  const subjects = subjectsRes?.data || [];
  const teachers = teachersRes?.data || [];

  const openAdd = () => {
    setEditingMapping(null);
    setClassId(classSections[0]?.id || "");
    setSubjectId(subjects[0]?.id || "");
    setTeacherId("");
    setOpenModal(true);
  };

  const openEdit = (row: ClassSubjectMappingDTO) => {
    setEditingMapping(row);
    setClassId(row.classId);
    setSubjectId(row.subjectId);
    setTeacherId(row.teacherId || "");
    setOpenModal(true);
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        classId,
        subjectId,
        teacherId: teacherId || null,
      };
      return apiClient(editingMapping ? `/courses/mappings/${editingMapping.id}` : "/courses/mappings", {
        method: editingMapping ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
    },
    onSuccess: (res) => {
      if (!res.success) {
        showError(res.error, "Failed to save course mapping");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["courses-catalog"] });
      setOpenModal(false);
      showSuccess(editingMapping ? "Course mapping updated." : "Subject assigned to class successfully.");
    },
    onError: (err) => showError(err, "Failed to save course mapping"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiClient(`/courses/mappings/${id}`, {
        method: "DELETE",
      }),
    onSuccess: (res) => {
      if (!res.success) {
        showError(res.error, "Failed to remove course mapping");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["courses-catalog"] });
      setDeletingMapping(null);
      showSuccess("Course mapping removed.");
    },
    onError: (err) => showError(err, "Failed to remove course mapping"),
  });

  const columns: Column<ClassSubjectMappingDTO>[] = [
    {
      id: "class",
      label: "Class / Section",
      minWidth: 160,
      format: (_, row) =>
        row.classSection ? (
          <Box>
            <Typography variant="body2" fontWeight={700}>
              {row.classSection.className} - Section {row.classSection.section}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {row.academicYear?.label || ""}
            </Typography>
          </Box>
        ) : (
          `Class ID: ${row.classId}`
        ),
    },
    {
      id: "subject",
      label: "Subject",
      minWidth: 180,
      format: (_, row) => (
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <CourseIcon color="action" fontSize="small" />
          <Typography variant="body2" fontWeight={600}>
            {row.subject?.name || row.subjectId}
          </Typography>
        </Box>
      ),
    },
    {
      id: "code",
      label: "Subject Code",
      minWidth: 120,
      format: (_, row) => (row.subject?.code ? <Chip label={row.subject.code} size="small" variant="outlined" /> : "-"),
    },
    {
      id: "teacher",
      label: "Assigned Teacher",
      minWidth: 200,
      format: (_, row) => (
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <TeacherIcon color="action" fontSize="small" />
          <Typography variant="body2">
            {row.teacher ? `${row.teacher.firstName} ${row.teacher.lastName}` : "Unassigned"}
          </Typography>
        </Box>
      ),
    },
    {
      id: "actions",
      label: "Actions",
      align: "right",
      minWidth: 130,
      format: (_, row) => (
        <Box sx={{ display: "flex", gap: 0.5, justifyContent: "flex-end" }}>
          <Tooltip title="Edit Allocation">
            <IconButton size="small" color="primary" onClick={() => openEdit(row)}>
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Remove Allocation">
            <IconButton size="small" color="error" onClick={() => setDeletingMapping(row)}>
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ];

  return (
    <DashboardLayout>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
        <PageHeader
          title="Course & Curriculum Catalog"
          subtitle="Manage subject allocations, class mappings, and assigned teaching faculty."
          breadcrumbs={[{ label: "Courses" }]}
          actionLabel="Assign Subject to Class"
          actionIcon={<AddIcon />}
          onAction={openAdd}
        />

        <Grid container spacing={3}>
          <Grid item xs={12} md={4}>
            <Card variant="outlined">
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                  <ClassIcon color="primary" sx={{ fontSize: 40 }} />
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Mapped Courses
                    </Typography>
                    <Typography variant="h5" fontWeight={700}>
                      {catalog.length}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
          <Typography variant="h6" fontWeight={600} gutterBottom>
            Course Allocations
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <DataTable
            columns={columns}
            data={catalog}
            loading={isLoading}
            emptyTitle="No Course Allocations Found"
            emptyMessage="No subject allocations or curriculum mappings have been defined yet. Click 'Assign Subject to Class' to add one."
            emptyActionLabel="Assign Subject to Class"
            onEmptyAction={openAdd}
          />
        </Paper>
      </Box>

      {/* Create / Edit Mapping Modal */}
      <Dialog open={openModal} onClose={() => setOpenModal(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>
          {editingMapping ? "Edit Course Allocation" : "Assign Subject to Class"}
        </DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 2 }}>
          <FormControl fullWidth size="small">
            <InputLabel>Class & Section *</InputLabel>
            <Select value={classId} label="Class & Section *" onChange={(e) => setClassId(e.target.value)}>
              {classSections.map((cs) => (
                <MenuItem key={cs.id} value={cs.id}>
                  {cs.className} - Section {cs.section} ({cs.academicYear?.label || ""})
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth size="small">
            <InputLabel>Subject *</InputLabel>
            <Select value={subjectId} label="Subject *" onChange={(e) => setSubjectId(e.target.value)}>
              {subjects.map((sub) => (
                <MenuItem key={sub.id} value={sub.id}>
                  {sub.name} {sub.code ? `(${sub.code})` : ""}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth size="small">
            <InputLabel>Assigned Faculty Teacher</InputLabel>
            <Select value={teacherId} label="Assigned Faculty Teacher" onChange={(e) => setTeacherId(e.target.value)}>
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
          <Button onClick={() => setOpenModal(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!classId || !subjectId || saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
          >
            {saveMutation.isPending ? "Saving..." : "Save Allocation"}
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingMapping)}
        title="Remove Course Allocation"
        description={`Remove ${deletingMapping?.subject?.name || "this subject"} from ${deletingMapping?.classSection?.className || "this class"}?`}
        severity="warning"
        confirmText="Remove"
        loading={deleteMutation.isPending}
        onConfirm={() => deletingMapping && deleteMutation.mutate(deletingMapping.id)}
        onClose={() => setDeletingMapping(null)}
      />
    </DashboardLayout>
  );
}

