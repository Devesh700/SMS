"use client";

import React, { useState } from "react";
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Paper,
  Divider,
  Chip,
} from "@mui/material";
import {
  Domain as SchoolIcon,
  Add as AddIcon,
  Lock as AdminLockIcon,
  Edit as EditIcon,
  Block as ForbiddenIcon,
} from "@mui/icons-material";
import { DashboardLayout, useCurrentUser } from "@/components/layout/DashboardLayout";
import { DataTable, Column } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/ToastProvider";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { SchoolDTO, Role } from "@school-erp/shared-types";

function AdminContent() {
  const currentUser = useCurrentUser();
  const isSuperAdmin = currentUser?.role === Role.SUPER_ADMIN;

  const [openDialog, setOpenDialog] = useState(false);
  const [editingSchool, setEditingSchool] = useState<SchoolDTO | null>(null);

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [academicYearStart, setAcademicYearStart] = useState<number>(4);
  const [board, setBoard] = useState("");
  const [affiliationNo, setAffiliationNo] = useState("");
  const [udiseCode, setUdiseCode] = useState("");
  const [principalName, setPrincipalName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [stateVal, setStateVal] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [gstin, setGstin] = useState("");
  const [gstRegistered, setGstRegistered] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");

  const queryClient = useQueryClient();
  const { showSuccessToast, showErrorToast } = useToast();

  const { data: schoolsRes, isLoading } = useQuery({
    queryKey: ["admin-schools"],
    queryFn: () => apiClient<SchoolDTO[]>("/schools"),
    enabled: isSuperAdmin,
  });

  const schools = schoolsRes?.data || [];

  const resetForm = () => {
    setEditingSchool(null);
    setName("");
    setCode("");
    setTimezone("Asia/Kolkata");
    setAcademicYearStart(4);
    setBoard("");
    setAffiliationNo("");
    setUdiseCode("");
    setPrincipalName("");
    setPhone("");
    setEmail("");
    setWebsite("");
    setAddress("");
    setCity("");
    setStateVal("");
    setPostalCode("");
    setGstin("");
    setGstRegistered(false);
    setAdminEmail("");
    setAdminPassword("");
  };

  const openEditSchool = (school: SchoolDTO) => {
    setEditingSchool(school);
    setName(school.name || "");
    setCode(school.code || "");
    setTimezone(school.timezone || "Asia/Kolkata");
    setAcademicYearStart(school.academicYearStart || 4);
    setBoard(school.board || "");
    setAffiliationNo(school.affiliationNo || "");
    setUdiseCode(school.udiseCode || "");
    setPrincipalName(school.principalName || "");
    setPhone(school.phone || "");
    setEmail(school.email || "");
    setWebsite(school.website || "");
    setAddress(school.address || "");
    setCity(school.city || "");
    setStateVal(school.state || "");
    setPostalCode(school.postalCode || "");
    setGstin(school.gstin || "");
    setGstRegistered(Boolean(school.gstRegistered));
    setOpenDialog(true);
  };

  const saveSchoolMutation = useMutation({
    mutationFn: () => {
      const payload: Record<string, any> = {
        name,
        timezone,
        academicYearStart: Number(academicYearStart) || 4,
        board: board || null,
        affiliationNo: affiliationNo || null,
        udiseCode: udiseCode || null,
        principalName: principalName || null,
        phone: phone || null,
        email: email || null,
        website: website || null,
        address: address || null,
        city: city || null,
        state: stateVal || null,
        postalCode: postalCode || null,
        gstin: gstin || null,
        gstRegistered,
      };
      if (editingSchool) {
        return apiClient<SchoolDTO>(`/schools/${editingSchool.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      }
      return apiClient<any>("/schools", {
        method: "POST",
        body: JSON.stringify({ ...payload, code, adminEmail, adminPassword }),
      });
    },
    onSuccess: (res) => {
      if (!res.success) {
        showErrorToast(res.error, editingSchool ? "Failed to update school." : "Failed to provision new school tenant.");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["admin-schools"] });
      setOpenDialog(false);
      showSuccessToast(
        editingSchool
          ? `School '${res.data?.name || name}' updated successfully.`
          : `School '${res.data?.school?.name || name}' onboarded successfully with admin credentials.`
      );
      resetForm();
    },
    onError: (err: any) => {
      showErrorToast(err, editingSchool ? "Failed to update school." : "Failed to provision new school tenant.");
    },
  });

  const columns: Column<SchoolDTO>[] = [
    {
      id: "name",
      label: "School Name",
      minWidth: 200,
      format: (val, row) => (
        <Box>
          <Typography variant="body2" fontWeight={700}>
            {val}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {[row.board, row.city, row.state].filter(Boolean).join(" • ") || "Profile incomplete"}
          </Typography>
        </Box>
      ),
    },
    {
      id: "code",
      label: "School Code",
      minWidth: 130,
      format: (val) => <Chip label={val} color="primary" size="small" sx={{ fontWeight: 700 }} />,
    },
    {
      id: "principalName",
      label: "Principal / Contact",
      minWidth: 170,
      format: (val, row) => (
        <Box>
          <Typography variant="body2">{val || "-"}</Typography>
          <Typography variant="caption" color="text.secondary">{row.phone || row.email || "-"}</Typography>
        </Box>
      ),
    },
    {
      id: "gstin",
      label: "GST / Affiliation",
      minWidth: 150,
      format: (val, row) => (
        <Box>
          <Typography variant="caption" display="block">Affil: {row.affiliationNo || "-"}</Typography>
          <Typography variant="caption" color="text.secondary">GSTIN: {val || "Unregistered"}</Typography>
        </Box>
      ),
    },
    {
      id: "createdAt",
      label: "Onboarded Date",
      minWidth: 130,
      format: (val) => new Date(val).toLocaleDateString(),
    },
    {
      id: "actions",
      label: "Actions",
      align: "right",
      minWidth: 100,
      format: (_, row) => (
        <Button size="small" variant="outlined" startIcon={<EditIcon />} onClick={() => openEditSchool(row)}>
          Edit
        </Button>
      ),
    },
  ];

  if (currentUser && !isSuperAdmin) {
    return (
      <Paper variant="outlined" sx={{ p: 5, textAlign: "center", borderRadius: 3, maxWidth: 560, mx: "auto", mt: 4 }}>
        <ForbiddenIcon color="error" sx={{ fontSize: 56, mb: 1.5 }} />
        <Typography variant="h5" fontWeight={800} gutterBottom>
          Super Admin Access Required
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          School provisioning and multi-tenant directory management are restricted to Super Administrators. To edit your own school profile, visit System Config.
        </Typography>
        <Button variant="contained" href="/config">
          Go to System Config
        </Button>
      </Paper>
    );
  }

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
        <PageHeader
          title="Super Admin — School Provisioning Portal"
          subtitle="Onboard new school tenants, manage institutional profiles, and update administrative settings."
          actionText="Provision New School"
          actionIcon={<AddIcon />}
          onActionClick={() => {
            resetForm();
            setOpenDialog(true);
          }}
        />

        <Grid container spacing={3}>
          <Grid item xs={12} md={4}>
            <Card variant="outlined">
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                  <SchoolIcon color="primary" sx={{ fontSize: 40 }} />
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Active School Tenants
                    </Typography>
                    <Typography variant="h5" fontWeight={700}>
                      {schools.length}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
          <Typography variant="h6" fontWeight={600} gutterBottom>
            Registered Schools & Tenants Directory
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <DataTable
            columns={columns}
            data={schools}
            loading={isLoading}
            emptyTitle="No Schools Onboarded"
            emptyMessage="No school tenants have been provisioned yet. Click 'Provision New School' to add one."
            emptyActionText="Provision New School"
            onEmptyAction={() => {
              resetForm();
              setOpenDialog(true);
            }}
          />
        </Paper>

        {/* Provision / Edit School Dialog */}
        <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="md" fullWidth>
          <DialogTitle sx={{ fontWeight: 700 }}>
            {editingSchool ? `Edit School Profile — ${editingSchool.name}` : "Provision New School Tenant"}
          </DialogTitle>
          <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 2 }}>
            <Typography variant="subtitle2" color="primary.main" fontWeight={700}>
              Institutional & Affiliation Details
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField label="School Name *" fullWidth size="small" value={name} onChange={(e) => setName(e.target.value)} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="School Code *"
                  fullWidth
                  size="small"
                  value={code}
                  disabled={Boolean(editingSchool)}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  helperText={editingSchool ? "Immutable tenant login identifier" : "Unique tenant code used during login"}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField label="Board (e.g. CBSE / ICSE / State)" fullWidth size="small" value={board} onChange={(e) => setBoard(e.target.value)} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField label="Affiliation No" fullWidth size="small" value={affiliationNo} onChange={(e) => setAffiliationNo(e.target.value)} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField label="UDISE Code" fullWidth size="small" value={udiseCode} onChange={(e) => setUdiseCode(e.target.value)} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField label="Principal Name" fullWidth size="small" value={principalName} onChange={(e) => setPrincipalName(e.target.value)} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField label="Official Phone" fullWidth size="small" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField label="Official Email" fullWidth size="small" value={email} onChange={(e) => setEmail(e.target.value)} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField label="Website" fullWidth size="small" value={website} onChange={(e) => setWebsite(e.target.value)} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField label="Timezone" fullWidth size="small" value={timezone} onChange={(e) => setTimezone(e.target.value)} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  label="Academic Year Start Month (1-12)"
                  type="number"
                  fullWidth
                  size="small"
                  value={academicYearStart}
                  onChange={(e) => setAcademicYearStart(Number(e.target.value))}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField label="Street Address" fullWidth size="small" value={address} onChange={(e) => setAddress(e.target.value)} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField label="City" fullWidth size="small" value={city} onChange={(e) => setCity(e.target.value)} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField label="State" fullWidth size="small" value={stateVal} onChange={(e) => setStateVal(e.target.value)} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField label="Postal / PIN Code" fullWidth size="small" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="GSTIN (Optional)" fullWidth size="small" value={gstin} onChange={(e) => setGstin(e.target.value.toUpperCase())} />
              </Grid>
              <Grid item xs={12} sm={6} sx={{ display: "flex", alignItems: "center" }}>
                <Button
                  variant={gstRegistered ? "contained" : "outlined"}
                  size="small"
                  onClick={() => setGstRegistered(!gstRegistered)}
                >
                  {gstRegistered ? "GST Registered: YES" : "GST Registered: NO"}
                </Button>
              </Grid>
            </Grid>

            {!editingSchool && (
              <>
                <Divider sx={{ my: 1 }} />
                <Typography variant="subtitle2" color="primary.main" fontWeight={700}>
                  Initial Admin Credentials
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="Admin Email Address *"
                      fullWidth
                      size="small"
                      type="email"
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="Admin Initial Password *"
                      fullWidth
                      size="small"
                      type="password"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                    />
                  </Grid>
                </Grid>
              </>
            )}
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
            <Button
              variant="contained"
              startIcon={<AdminLockIcon />}
              onClick={() => saveSchoolMutation.mutate()}
              disabled={
                !name ||
                (!editingSchool && (!code || !adminEmail || !adminPassword)) ||
                saveSchoolMutation.isPending
              }
            >
              {editingSchool ? "Save School Changes" : "Provision School & Login"}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
  );
}

export default function AdminPage() {
  return (
    <DashboardLayout>
      <AdminContent />
    </DashboardLayout>
  );
}

