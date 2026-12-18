"use client";

import React, { useState } from "react";
import {
  Box,
  Typography,
  Card,
  CardContent,
  TextField,
  Grid,
  Chip,
  IconButton,
  Tooltip,
} from "@mui/material";
import {
  Add as AddIcon,
  Search as SearchIcon,
  Visibility as ViewIcon,
  Edit as EditIcon,
} from "@mui/icons-material";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable, Column } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TeacherFormModal } from "@/components/ui/TeacherFormModal";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { TeacherDTO } from "@school-erp/shared-types";
import Link from "next/link";

export default function TeachersPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [openModal, setOpenModal] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<TeacherDTO | null>(null);

  const queryParams = new URLSearchParams({
    page: (page + 1).toString(),
    limit: rowsPerPage.toString(),
    ...(search ? { search } : {}),
  });

  const { data: teachersRes, isLoading } = useQuery({
    queryKey: ["teachers", search, page, rowsPerPage],
    queryFn: () => apiClient<TeacherDTO[]>(`/teachers?${queryParams.toString()}`),
  });

  const teachers = teachersRes?.data || [];
  const meta = teachersRes?.meta;

  const columns: Column<TeacherDTO>[] = [
    {
      id: "employeeId",
      label: "Emp ID",
      minWidth: 130,
      format: (val) => (
        <Chip label={val || "Not Assigned"} size="small" variant={val ? "filled" : "outlined"} sx={{ fontWeight: 700 }} />
      ),
    },
    {
      id: "name",
      label: "Teacher Name",
      minWidth: 180,
      format: (_, row) => (
        <Link href={`/teachers/${row.id}`} style={{ textDecoration: "none" }}>
          <Typography variant="body2" fontWeight={700} color="primary.main" sx={{ "&:hover": { textDecoration: "underline" } }}>
            {row.firstName} {row.middleName ? `${row.middleName} ` : ""}{row.lastName}
          </Typography>
        </Link>
      ),
    },
    {
      id: "department",
      label: "Department & Role",
      minWidth: 170,
      format: (_, row) => (
        <Box>
          <Typography variant="body2" fontWeight={600} color="#1e293b">
            {row.department || "Unassigned"}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {row.designation || row.qualification || "-"}
          </Typography>
        </Box>
      ),
    },
    {
      id: "phone",
      label: "Contact",
      minWidth: 160,
      format: (_, row) => (
        <Box>
          <Typography variant="body2">{row.phone || "-"}</Typography>
          <Typography variant="caption" color="text.secondary">
            {row.email || row.user?.email || "-"}
          </Typography>
        </Box>
      ),
    },
    {
      id: "status",
      label: "Status",
      minWidth: 100,
      format: (val) => <StatusBadge status={val || "ACTIVE"} />,
    },
    {
      id: "classTeacher",
      label: "Class Teacher",
      minWidth: 140,
      format: (_, row) =>
        row.representedClasses && row.representedClasses.length > 0 ? (
          <Chip
            label={`${row.representedClasses[0].className} - ${row.representedClasses[0].section}`}
            color="success"
            size="small"
            sx={{ fontWeight: 700 }}
          />
        ) : (
          <Typography variant="caption" color="text.secondary">Subject Faculty</Typography>
        ),
    },
    {
      id: "actions",
      label: "Actions",
      align: "center",
      minWidth: 120,
      format: (_, row) => (
        <Box sx={{ display: "flex", gap: 0.5, justifyContent: "center" }}>
          <Tooltip title="Edit Faculty Profile">
            <IconButton
              size="small"
              color="primary"
              aria-label={`Edit ${row.firstName}`}
              onClick={() => {
                setEditingTeacher(row);
                setOpenModal(true);
              }}
            >
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="View Comprehensive Profile">
            <IconButton component={Link} href={`/teachers/${row.id}`} size="small" color="info" aria-label={`View ${row.firstName}`}>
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
        title="Teachers & Faculty Staff Directory"
        subtitle="Manage faculty employment records, class teacher assignments, qualifications, and payroll details."
        breadcrumbs={[{ label: "Teachers & Staff" }]}
        actionLabel="Add Faculty Member"
        actionIcon={<AddIcon />}
        onAction={() => {
          setEditingTeacher(null);
          setOpenModal(true);
        }}
      />

      <Card variant="outlined" sx={{ mb: 3, borderRadius: 3 }}>
        <CardContent>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6} md={4}>
              <TextField
                fullWidth
                size="small"
                label="Search Teachers"
                placeholder="Name, employee ID, department..."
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
          </Grid>
        </CardContent>
      </Card>

      <DataTable
        columns={columns}
        data={teachers}
        loading={isLoading}
        emptyTitle="No Faculty Records Found"
        emptyMessage="No teacher profiles registered. Add your first faculty member to begin assigning classes."
        emptyActionLabel="Add Faculty Member"
        onEmptyAction={() => {
          setEditingTeacher(null);
          setOpenModal(true);
        }}
        page={page}
        rowsPerPage={rowsPerPage}
        totalCount={meta?.total}
        onPageChange={(newPage) => setPage(newPage)}
        onRowsPerPageChange={(newRows) => setRowsPerPage(newRows)}
      />

      <TeacherFormModal
        open={openModal}
        onClose={() => setOpenModal(false)}
        teacher={editingTeacher}
      />
    </DashboardLayout>
  );
}
