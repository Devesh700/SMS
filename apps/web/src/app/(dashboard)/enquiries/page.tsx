"use client";

import React, { useState, useMemo } from "react";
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
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Tooltip,
  IconButton,
  InputAdornment,
} from "@mui/material";
import {
  ContactMail as LeadIcon,
  Add as AddIcon,
  Edit as EditIcon,
  PersonAdd as PersonAddIcon,
  Search as SearchIcon,
} from "@mui/icons-material";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { DataTable, Column } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PageHeader } from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/ToastProvider";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { EnquiryDTO } from "@school-erp/shared-types";
import { useRouter } from "next/navigation";

export default function EnquiriesPage() {
  const router = useRouter();
  const [openEnquiryDialog, setOpenEnquiryDialog] = useState(false);
  const [editingEnquiry, setEditingEnquiry] = useState<EnquiryDTO | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Form states
  const [name, setName] = useState("");
  const [parentName, setParentName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [gradeApplying, setGradeApplying] = useState("");
  const [source, setSource] = useState("WALK_IN");
  const [followUpAt, setFollowUpAt] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState("NEW");

  const queryClient = useQueryClient();
  const { showSuccessToast, showErrorToast } = useToast();

  const { data: enquiriesRes, isLoading } = useQuery({
    queryKey: ["enquiries"],
    queryFn: () => apiClient<EnquiryDTO[]>("/enquiries"),
  });

  const enquiries = enquiriesRes?.data || [];

  const filteredEnquiries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((e) => {
      if (statusFilter !== "ALL" && e.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (e.name || "").toLowerCase().includes(q) ||
        (e.parentName || "").toLowerCase().includes(q) ||
        (e.phone || "").toLowerCase().includes(q) ||
        (e.gradeApplying || "").toLowerCase().includes(q)
      );
    });
  }, [enquiries, search, statusFilter]);

  const handleOpenCreate = () => {
    setEditingEnquiry(null);
    setName("");
    setParentName("");
    setPhone("");
    setEmail("");
    setGradeApplying("");
    setSource("WALK_IN");
    setFollowUpAt("");
    setNotes("");
    setStatus("NEW");
    setOpenEnquiryDialog(true);
  };

  const handleOpenEdit = (enq: EnquiryDTO) => {
    setEditingEnquiry(enq);
    setName(enq.name || enq.applicantName || "");
    setParentName(enq.parentName || "");
    setPhone(enq.phone || "");
    setEmail(enq.email || "");
    setGradeApplying(enq.gradeApplying || "");
    setSource(enq.source || "WALK_IN");
    setFollowUpAt(enq.followUpAt ? new Date(enq.followUpAt).toISOString().split("T")[0] : "");
    setNotes(enq.notes || "");
    setStatus(enq.status || "NEW");
    setOpenEnquiryDialog(true);
  };

  const saveEnquiryMutation = useMutation({
    mutationFn: () => {
      const payload = {
        name,
        parentName: parentName || null,
        phone,
        email: email || null,
        gradeApplying: gradeApplying || null,
        source: source || null,
        followUpAt: followUpAt || null,
        notes: notes || null,
        ...(editingEnquiry ? { status } : {}),
      };
      return editingEnquiry
        ? apiClient(`/enquiries/${editingEnquiry.id}`, {
            method: "PUT",
            body: JSON.stringify(payload),
          })
        : apiClient("/enquiries", {
            method: "POST",
            body: JSON.stringify(payload),
          });
    },
    onSuccess: (res: any) => {
      if (!res?.success) {
        showErrorToast(res?.error, editingEnquiry ? "Failed to update enquiry." : "Failed to register enquiry.");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["enquiries"] });
      setOpenEnquiryDialog(false);
      setEditingEnquiry(null);
      showSuccessToast(editingEnquiry ? "Enquiry details updated successfully." : "Admission enquiry registered successfully.");
    },
    onError: (err: any) => {
      showErrorToast(err, editingEnquiry ? "Failed to update enquiry." : "Failed to register enquiry.");
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiClient(`/enquiries/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    onSuccess: (res: any) => {
      if (!res?.success) {
        showErrorToast(res?.error, "Failed to update enquiry status.");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["enquiries"] });
      showSuccessToast("Enquiry status updated.");
    },
    onError: (err: any) => {
      showErrorToast(err, "Failed to update enquiry status.");
    },
  });

  const columns: Column<EnquiryDTO>[] = [
    {
      id: "name",
      label: "Applicant / Parent",
      minWidth: 200,
      format: (val, row) => (
        <Box>
          <Typography variant="body2" fontWeight={600}>
            {val}
          </Typography>
          {(row.parentName || row.gradeApplying) && (
            <Typography variant="caption" color="text.secondary">
              {[row.parentName ? `Parent: ${row.parentName}` : null, row.gradeApplying ? `Grade: ${row.gradeApplying}` : null]
                .filter(Boolean)
                .join(" • ")}
            </Typography>
          )}
        </Box>
      ),
    },
    {
      id: "phone",
      label: "Contact",
      minWidth: 150,
      format: (val, row) => (
        <Box>
          <Typography variant="body2">{val}</Typography>
          {row.email && (
            <Typography variant="caption" color="text.secondary">
              {row.email}
            </Typography>
          )}
        </Box>
      ),
    },
    {
      id: "source",
      label: "Source / Follow-up",
      minWidth: 140,
      format: (val, row) => (
        <Box>
          <Typography variant="body2">{val || "WALK_IN"}</Typography>
          {row.followUpAt && (
            <Typography variant="caption" color="primary.main">
              Follow-up: {new Date(row.followUpAt).toLocaleDateString("en-IN")}
            </Typography>
          )}
        </Box>
      ),
    },
    {
      id: "status",
      label: "Lead Status",
      minWidth: 120,
      format: (val) => <StatusBadge status={val} />,
    },
    {
      id: "createdAt",
      label: "Enquiry Date",
      minWidth: 120,
      format: (val) => new Date(val).toLocaleDateString("en-IN"),
    },
    {
      id: "actions",
      label: "Actions & Pipeline",
      align: "right",
      minWidth: 280,
      format: (_, row) => (
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 1 }}>
          <Tooltip title="Edit Lead Details">
            <IconButton size="small" color="primary" onClick={() => handleOpenEdit(row)}>
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <Select
              value={row.status}
              onChange={(e) => updateStatusMutation.mutate({ id: row.id, status: e.target.value })}
            >
              <MenuItem value="NEW">NEW</MenuItem>
              <MenuItem value="CONTACTED">CONTACTED</MenuItem>
              <MenuItem value="VISITED">VISITED</MenuItem>
              <MenuItem value="ADMITTED">ADMITTED</MenuItem>
              <MenuItem value="LOST">LOST</MenuItem>
            </Select>
          </FormControl>
          <Tooltip title="Convert enquiry directly into enrolled student">
            <Button
              size="small"
              variant={row.status === "ADMITTED" ? "contained" : "outlined"}
              color="primary"
              startIcon={<PersonAddIcon fontSize="small" />}
              onClick={() => {
                const fullName = (row.name || row.applicantName || "").trim();
                const parts = fullName.split(" ");
                const firstName = parts[0] || "";
                const lastName = parts.slice(1).join(" ") || "Student";
                const params = new URLSearchParams({
                  enroll: "true",
                  firstName,
                  lastName,
                  guardianPhone: row.phone || "",
                  ...(row.parentName ? { guardianName: row.parentName } : {}),
                });
                router.push(`/students?${params.toString()}`);
              }}
              sx={{ textTransform: "none", fontSize: "0.75rem", whiteSpace: "nowrap", borderRadius: 1.5 }}
            >
              Enroll
            </Button>
          </Tooltip>
        </Box>
      ),
    },
  ];

  return (
    <DashboardLayout>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
        <PageHeader
          title="Admissions Enquiry & Lead Pipeline"
          subtitle="Track prospect enquiries, follow-ups, and student enrollment conversion pipeline."
          actionText="New Admission Lead"
          actionIcon={<AddIcon />}
          onActionClick={handleOpenCreate}
        />

        <Grid container spacing={3}>
          <Grid item xs={12} md={4}>
            <Card variant="outlined">
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                  <LeadIcon color="primary" sx={{ fontSize: 40 }} />
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Total Leads
                    </Typography>
                    <Typography variant="h5" fontWeight={700}>
                      {enquiries.length}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={4}>
            <Card variant="outlined">
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                  <PersonAddIcon color="success" sx={{ fontSize: 40 }} />
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Admitted Leads
                    </Typography>
                    <Typography variant="h5" fontWeight={700}>
                      {enquiries.filter((e) => e.status === "ADMITTED").length}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 2, mb: 2 }}>
            <Typography variant="h6" fontWeight={600}>
              Enquiry Leads Directory
            </Typography>
            <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap" }}>
              <TextField
                size="small"
                placeholder="Search applicant, parent, phone, grade..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                sx={{ width: { xs: "100%", sm: 280 } }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon fontSize="small" color="action" />
                    </InputAdornment>
                  ),
                }}
              />
              <FormControl size="small" sx={{ minWidth: 150 }}>
                <InputLabel>Status</InputLabel>
                <Select
                  value={statusFilter}
                  label="Status"
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <MenuItem value="ALL">All Statuses</MenuItem>
                  <MenuItem value="NEW">NEW</MenuItem>
                  <MenuItem value="CONTACTED">CONTACTED</MenuItem>
                  <MenuItem value="VISITED">VISITED</MenuItem>
                  <MenuItem value="ADMITTED">ADMITTED</MenuItem>
                  <MenuItem value="LOST">LOST</MenuItem>
                </Select>
              </FormControl>
            </Box>
          </Box>
          <Divider sx={{ mb: 2 }} />
          <DataTable
            columns={columns}
            data={filteredEnquiries}
            loading={isLoading}
            emptyTitle="No Admission Enquiries"
            emptyMessage="No admission inquiries or prospect leads match your filter."
            emptyActionText="New Admission Lead"
            onEmptyAction={handleOpenCreate}
          />
        </Paper>

        {/* Create / Edit Enquiry Dialog */}
        <Dialog open={openEnquiryDialog} onClose={() => setOpenEnquiryDialog(false)} maxWidth="sm" fullWidth>
          <DialogTitle sx={{ fontWeight: 700 }}>
            {editingEnquiry ? "Edit Admission Enquiry" : "New Admission Enquiry"}
          </DialogTitle>
          <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 2 }}>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2, mt: 0.5 }}>
              <TextField
                label="Applicant Name"
                required
                fullWidth
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <TextField
                label="Parent / Guardian Name"
                fullWidth
                value={parentName}
                onChange={(e) => setParentName(e.target.value)}
              />
              <TextField
                label="Contact Phone"
                required
                fullWidth
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              <TextField
                label="Email (Optional)"
                type="email"
                fullWidth
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <TextField
                label="Grade Applying For"
                placeholder="e.g. Class 6"
                fullWidth
                value={gradeApplying}
                onChange={(e) => setGradeApplying(e.target.value)}
              />
              <FormControl fullWidth>
                <InputLabel>Source Channel</InputLabel>
                <Select
                  value={source}
                  label="Source Channel"
                  onChange={(e) => setSource(e.target.value)}
                >
                  <MenuItem value="WALK_IN">Walk-in Visit</MenuItem>
                  <MenuItem value="WEBSITE">Website Form</MenuItem>
                  <MenuItem value="REFERRAL">Parent Referral</MenuItem>
                  <MenuItem value="CAMPAIGN">Ad Campaign</MenuItem>
                </Select>
              </FormControl>
              <TextField
                label="Next Follow-Up Date"
                type="date"
                InputLabelProps={{ shrink: true }}
                fullWidth
                value={followUpAt}
                onChange={(e) => setFollowUpAt(e.target.value)}
              />
              {editingEnquiry && (
                <FormControl fullWidth>
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={status}
                    label="Status"
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    <MenuItem value="NEW">NEW</MenuItem>
                    <MenuItem value="CONTACTED">CONTACTED</MenuItem>
                    <MenuItem value="VISITED">VISITED</MenuItem>
                    <MenuItem value="ADMITTED">ADMITTED</MenuItem>
                    <MenuItem value="LOST">LOST</MenuItem>
                  </Select>
                </FormControl>
              )}
            </Box>
            <TextField
              label="Counselor Notes"
              placeholder="e.g. Requested campus tour on Saturday; interested in Science stream."
              multiline
              rows={2}
              fullWidth
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setOpenEnquiryDialog(false)}>Cancel</Button>
            <Button
              variant="contained"
              onClick={() => saveEnquiryMutation.mutate()}
              disabled={!name || !phone || saveEnquiryMutation.isPending}
            >
              {editingEnquiry ? "Save Changes" : "Save Lead"}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </DashboardLayout>
  );
}
