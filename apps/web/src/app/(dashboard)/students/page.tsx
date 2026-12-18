"use client";

import React, { useState, useEffect, Suspense } from "react";
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  TextField,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Grid,
  IconButton,
  Tooltip,
  Chip,
} from "@mui/material";
import {
  Add as AddIcon,
  Search as SearchIcon,
  Visibility as ViewIcon,
  Edit as EditIcon,
  FileUpload as ImportIcon,
  Payments as PaymentsIcon,
  QrCode2 as QrCodeIcon,
} from "@mui/icons-material";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable, Column } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { QuickFeeModal } from "@/components/ui/QuickFeeModal";
import { StudentIdCardModal } from "@/components/ui/StudentIdCardModal";
import { StudentFormModal, StudentFormValues } from "@/components/ui/StudentFormModal";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { StudentDTO, StudentStatus, ClassSectionDTO } from "@school-erp/shared-types";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

function StudentsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [classSectionFilter, setClassSectionFilter] = useState<string>("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const [openModal, setOpenModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentDTO | null>(null);
  const [prefill, setPrefill] = useState<Partial<StudentFormValues> | undefined>(undefined);

  const [selectedStudentForFee, setSelectedStudentForFee] = useState<StudentDTO | null>(null);
  const [selectedStudentForIdCard, setSelectedStudentForIdCard] = useState<StudentDTO | null>(null);

  const queryParams = new URLSearchParams({
    page: (page + 1).toString(),
    limit: rowsPerPage.toString(),
    ...(search ? { search } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(classSectionFilter ? { classSectionId: classSectionFilter } : {}),
  });

  const { data: studentsRes, isLoading } = useQuery({
    queryKey: ["students", search, statusFilter, classSectionFilter, page, rowsPerPage],
    queryFn: () => apiClient<StudentDTO[]>(`/students?${queryParams.toString()}`),
  });

  const { data: classSecRes } = useQuery({
    queryKey: ["class-sections"],
    queryFn: () => apiClient<ClassSectionDTO[]>("/config/class-sections"),
  });

  const students = studentsRes?.data || [];
  const meta = studentsRes?.meta;
  const classSections = classSecRes?.data || [];

  useEffect(() => {
    if (searchParams?.get("enroll") === "true") {
      setEditingStudent(null);
      setPrefill({
        firstName: searchParams.get("firstName") || "",
        lastName: searchParams.get("lastName") || "",
        guardianPhone: searchParams.get("guardianPhone") || "",
        guardianName: searchParams.get("guardianName") || "",
      });
      setOpenModal(true);
    }
  }, [searchParams]);

  const columns: Column<StudentDTO>[] = [
    { id: "admissionNo", label: "Admission No", minWidth: 130 },
    {
      id: "name",
      label: "Student Name",
      minWidth: 180,
      format: (_, row) => (
        <Link href={`/students/${row.id}`} style={{ textDecoration: "none" }}>
          <Typography variant="body2" fontWeight={700} color="primary.main" sx={{ "&:hover": { textDecoration: "underline" } }}>
            {row.firstName} {row.middleName ? `${row.middleName} ` : ""}{row.lastName}
          </Typography>
        </Link>
      ),
    },
    {
      id: "class",
      label: "Class & Section",
      minWidth: 130,
      format: (_, row) =>
        row.classSection ? (
          <Chip label={`${row.classSection.className} - ${row.classSection.section}`} size="small" variant="outlined" />
        ) : (
          row.classId || "-"
        ),
    },
    { id: "gender", label: "Gender", minWidth: 80, format: (val) => val || "-" },
    { id: "guardianName", label: "Guardian / Father", minWidth: 150, format: (val, row) => val || row.fatherName || "-" },
    { id: "guardianPhone", label: "Contact Phone", minWidth: 130, format: (val, row) => val || row.phone || "-" },
    {
      id: "status",
      label: "Status",
      minWidth: 100,
      format: (val) => <StatusBadge status={val} />,
    },
    {
      id: "actions",
      label: "Actions",
      align: "center",
      minWidth: 210,
      format: (_, row) => (
        <Box sx={{ display: "flex", gap: 0.5, justifyContent: "center" }}>
          <Tooltip title="Edit Student Profile">
            <IconButton
              size="small"
              color="primary"
              aria-label={`Edit ${row.firstName}`}
              onClick={() => {
                setEditingStudent(row);
                setPrefill(undefined);
                setOpenModal(true);
              }}
            >
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Digital ID & Token QR">
            <IconButton
              size="small"
              color="secondary"
              aria-label={`ID Card ${row.firstName}`}
              onClick={() => setSelectedStudentForIdCard(row)}
            >
              <QrCodeIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="1-Click Fee Payment">
            <IconButton
              size="small"
              color="success"
              aria-label={`Collect Fee ${row.firstName}`}
              onClick={() => setSelectedStudentForFee(row)}
            >
              <PaymentsIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="View Profile & History">
            <IconButton component={Link} href={`/students/${row.id}`} size="small" color="info" aria-label={`View ${row.firstName}`}>
              <ViewIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ];

  return (
    <DashboardLayout>
      <PageHeader
        title="Student Directory"
        subtitle="Manage student profiles, enrollments, digital ID cards, and financial history."
        breadcrumbs={[{ label: "Students" }]}
        actionLabel="Enroll Student"
        actionIcon={<AddIcon />}
        onAction={() => {
          setEditingStudent(null);
          setPrefill(undefined);
          setOpenModal(true);
        }}
      />

      <Card variant="outlined" sx={{ mb: 3, borderRadius: 3 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={6} md={4}>
              <TextField
                fullWidth
                size="small"
                label="Search Students"
                placeholder="Name, admission no, phone..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                InputProps={{
                  startAdornment: <SearchIcon sx={{ color: "text.secondary", mr: 1 }} />,
                }}
              />
            </Grid>
            <Grid item xs={12} sm={3} md={2.5}>
              <FormControl fullWidth size="small">
                <InputLabel>Filter by Class</InputLabel>
                <Select
                  value={classSectionFilter}
                  label="Filter by Class"
                  onChange={(e) => {
                    setClassSectionFilter(e.target.value);
                    setPage(0);
                  }}
                >
                  <MenuItem value="">All Classes</MenuItem>
                  {classSections.map((cs) => (
                    <MenuItem key={cs.id} value={cs.id}>
                      {cs.className} - {cs.section}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={3} md={2.5}>
              <FormControl fullWidth size="small">
                <InputLabel>Filter by Status</InputLabel>
                <Select
                  value={statusFilter}
                  label="Filter by Status"
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(0);
                  }}
                >
                  <MenuItem value="">All Statuses</MenuItem>
                  <MenuItem value={StudentStatus.ACTIVE}>Active</MenuItem>
                  <MenuItem value={StudentStatus.ALUMNI}>Alumni</MenuItem>
                  <MenuItem value={StudentStatus.TRANSFERRED}>Transferred</MenuItem>
                  <MenuItem value={StudentStatus.DROPPED}>Dropped</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={3} sx={{ display: "flex", justifyContent: "flex-end" }}>
              <Button
                variant="outlined"
                startIcon={<ImportIcon />}
                onClick={() => router.push("/import")}
                sx={{ borderRadius: 2, textTransform: "none", fontWeight: 600 }}
              >
                Import Excel Roster
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      <DataTable
        columns={columns}
        data={students}
        loading={isLoading}
        emptyTitle="No Students Enrolled"
        emptyMessage="No student profiles found matching your search or filters. Enroll your first student or import from Excel."
        emptyActionLabel="Enroll Student"
        onEmptyAction={() => {
          setEditingStudent(null);
          setPrefill(undefined);
          setOpenModal(true);
        }}
        page={page}
        rowsPerPage={rowsPerPage}
        totalCount={meta?.total}
        onPageChange={(newPage) => setPage(newPage)}
        onRowsPerPageChange={(newRows) => setRowsPerPage(newRows)}
      />

      <StudentFormModal
        open={openModal}
        onClose={() => setOpenModal(false)}
        student={editingStudent}
        prefill={prefill}
        onCreated={(created) => setSelectedStudentForIdCard(created)}
      />

      <QuickFeeModal
        open={!!selectedStudentForFee}
        onClose={() => setSelectedStudentForFee(null)}
        initialStudent={selectedStudentForFee}
      />

      <StudentIdCardModal
        open={!!selectedStudentForIdCard}
        onClose={() => setSelectedStudentForIdCard(null)}
        student={selectedStudentForIdCard}
      />
    </DashboardLayout>
  );
}

export default function StudentsPage() {
  return (
    <Suspense fallback={null}>
      <StudentsPageContent />
    </Suspense>
  );
}
