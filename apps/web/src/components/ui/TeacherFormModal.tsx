"use client";

import React, { useEffect, useState } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  Tabs,
  Tab,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormControlLabel,
  Checkbox,
  TextField,
} from "@mui/material";
import {
  Person as PersonIcon,
  Work as WorkIcon,
  AccountBalance as BankIcon,
} from "@mui/icons-material";
import { FormField } from "@/components/ui/FormField";
import { useToast } from "@/components/ui/ToastProvider";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { TeacherDTO } from "@school-erp/shared-types";

const teacherSchema = z.object({
  employeeId: z.string().optional(),
  firstName: z.string().min(1, "First name is required"),
  middleName: z.string().optional(),
  lastName: z.string().min(1, "Last name is required"),
  gender: z.string().optional(),
  dob: z.string().optional(),
  bloodGroup: z.string().optional(),
  department: z.string().optional(),
  designation: z.string().optional(),
  employmentType: z.string().default("FULL_TIME"),
  status: z.string().default("ACTIVE"),
  experienceYears: z.coerce.number().min(0).default(0),
  qualification: z.string().optional(),
  joinDate: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email("Invalid email format").optional().or(z.literal("")),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  postalCode: z.string().optional(),
  panNumber: z.string().optional(),
  aadhaarNumber: z.string().optional(),
  bankName: z.string().optional(),
  bankAccountNo: z.string().optional(),
  ifscCode: z.string().optional(),
  emergencyContactName: z.string().optional(),
  emergencyContactPhone: z.string().optional(),
  emergencyContactRelation: z.string().optional(),
  createAccount: z.boolean().default(true),
});

export type TeacherFormValues = z.infer<typeof teacherSchema>;

interface TeacherFormModalProps {
  open: boolean;
  onClose: () => void;
  teacher?: TeacherDTO | null;
}

export const TeacherFormModal: React.FC<TeacherFormModalProps> = ({
  open,
  onClose,
  teacher,
}) => {
  const isEdit = Boolean(teacher);
  const [modalTab, setModalTab] = useState(0);
  const { showSuccess, showError } = useToast();
  const queryClient = useQueryClient();

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TeacherFormValues>({
    resolver: zodResolver(teacherSchema),
    defaultValues: {
      employmentType: "FULL_TIME",
      status: "ACTIVE",
      experienceYears: 0,
      createAccount: true,
      gender: "FEMALE",
      bloodGroup: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    setModalTab(0);
    if (teacher) {
      reset({
        employeeId: teacher.employeeId || "",
        firstName: teacher.firstName || "",
        middleName: teacher.middleName || "",
        lastName: teacher.lastName || "",
        gender: teacher.gender || "",
        dob: teacher.dob ? new Date(teacher.dob).toISOString().split("T")[0] : "",
        bloodGroup: teacher.bloodGroup || "",
        department: teacher.department || "",
        designation: teacher.designation || "",
        employmentType: teacher.employmentType || "FULL_TIME",
        status: teacher.status || "ACTIVE",
        experienceYears: teacher.experienceYears ?? 0,
        qualification: teacher.qualification || "",
        joinDate: teacher.joinDate ? new Date(teacher.joinDate).toISOString().split("T")[0] : "",
        phone: teacher.phone || "",
        email: teacher.email || teacher.user?.email || "",
        address: teacher.address || "",
        city: teacher.city || "",
        state: teacher.state || "",
        postalCode: teacher.postalCode || "",
        panNumber: teacher.panNumber || "",
        aadhaarNumber: teacher.aadhaarNumber || "",
        bankName: teacher.bankName || "",
        bankAccountNo: teacher.bankAccountNo || "",
        ifscCode: teacher.ifscCode || "",
        emergencyContactName: teacher.emergencyContactName || "",
        emergencyContactPhone: teacher.emergencyContactPhone || "",
        emergencyContactRelation: teacher.emergencyContactRelation || "",
        createAccount: false,
      });
    } else {
      reset({
        employeeId: "",
        firstName: "",
        middleName: "",
        lastName: "",
        gender: "FEMALE",
        dob: "",
        bloodGroup: "",
        department: "Science & Mathematics",
        designation: "PGT",
        employmentType: "FULL_TIME",
        status: "ACTIVE",
        experienceYears: 0,
        qualification: "",
        joinDate: "",
        phone: "",
        email: "",
        address: "",
        city: "",
        state: "",
        postalCode: "",
        panNumber: "",
        aadhaarNumber: "",
        bankName: "",
        bankAccountNo: "",
        ifscCode: "",
        emergencyContactName: "",
        emergencyContactPhone: "",
        emergencyContactRelation: "",
        createAccount: true,
      });
    }
  }, [open, teacher, reset]);

  const mutation = useMutation({
    mutationFn: (values: TeacherFormValues) => {
      if (isEdit && teacher) {
        // Strictly omit immutable employeeId and createAccount on edit
        const { employeeId: _emp, createAccount: _acc, ...editableValues } = values;
        return apiClient<TeacherDTO>(`/teachers/${teacher.id}`, {
          method: "PUT",
          body: JSON.stringify(editableValues),
        });
      }
      return apiClient<TeacherDTO>("/teachers", {
        method: "POST",
        body: JSON.stringify(values),
      });
    },
    onSuccess: (res) => {
      if (!res.success) {
        showError(res.error, isEdit ? "Failed to update teacher profile" : "Failed to create teacher profile");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["teachers"] });
      if (teacher?.id) {
        queryClient.invalidateQueries({ queryKey: ["teacher", teacher.id] });
        queryClient.invalidateQueries({ queryKey: ["teacher-history", teacher.id] });
      }
      showSuccess(isEdit ? "Faculty profile updated successfully." : "Faculty profile created successfully.");
      onClose();
    },
    onError: (err) => showError(err, isEdit ? "Failed to update teacher profile" : "Failed to create teacher profile"),
  });

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle sx={{ fontWeight: 800 }}>
        {isEdit ? `Edit Faculty Profile — ${teacher?.firstName} ${teacher?.lastName}` : "Add Faculty & Teaching Staff Record"}
      </DialogTitle>

      <Box sx={{ borderBottom: 1, borderColor: "divider", px: 3 }}>
        <Tabs value={modalTab} onChange={(_, val) => setModalTab(val)}>
          <Tab icon={<PersonIcon fontSize="small" />} iconPosition="start" label="Personal & Bio" />
          <Tab icon={<WorkIcon fontSize="small" />} iconPosition="start" label="Employment & Dept" />
          <Tab icon={<BankIcon fontSize="small" />} iconPosition="start" label="Banking, PAN & Account" />
        </Tabs>
      </Box>

      <Box component="form" onSubmit={handleSubmit((vals) => mutation.mutate(vals))}>
        <DialogContent sx={{ p: 3 }}>
          <Box sx={{ display: modalTab === 0 ? "block" : "none" }}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={4}>
                <FormField label="First Name *" placeholder="e.g. Priya" {...register("firstName")} errorObj={errors.firstName} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormField label="Middle Name" placeholder="e.g. Kumari" {...register("middleName")} errorObj={errors.middleName} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormField label="Last Name *" placeholder="e.g. Sharma" {...register("lastName")} errorObj={errors.lastName} />
              </Grid>

              <Grid item xs={12} sm={6}>
                {isEdit ? (
                  <TextField
                    fullWidth
                    size="small"
                    label="Employee ID (Immutable)"
                    value={teacher?.employeeId || "Not Assigned"}
                    disabled
                    helperText="Permanent identifier; cannot be modified"
                  />
                ) : (
                  <FormField
                    label="Employee ID (Auto-generated if empty)"
                    placeholder="e.g. EMP-2026-0001"
                    {...register("employeeId")}
                    errorObj={errors.employeeId}
                  />
                )}
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormField label="Date of Birth" type="date" InputLabelProps={{ shrink: true }} {...register("dob")} errorObj={errors.dob} />
              </Grid>

              <Grid item xs={12} sm={6}>
                <Controller
                  name="gender"
                  control={control}
                  render={({ field }) => (
                    <FormControl fullWidth size="small">
                      <InputLabel>Gender</InputLabel>
                      <Select {...field} value={field.value || ""} label="Gender">
                        <MenuItem value="">Unspecified</MenuItem>
                        <MenuItem value="FEMALE">Female</MenuItem>
                        <MenuItem value="MALE">Male</MenuItem>
                        <MenuItem value="OTHER">Other</MenuItem>
                      </Select>
                    </FormControl>
                  )}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <Controller
                  name="bloodGroup"
                  control={control}
                  render={({ field }) => (
                    <FormControl fullWidth size="small">
                      <InputLabel>Blood Group</InputLabel>
                      <Select {...field} value={field.value || ""} label="Blood Group">
                        <MenuItem value="">Unspecified</MenuItem>
                        <MenuItem value="A+">A+</MenuItem>
                        <MenuItem value="A-">A-</MenuItem>
                        <MenuItem value="B+">B+</MenuItem>
                        <MenuItem value="B-">B-</MenuItem>
                        <MenuItem value="O+">O+</MenuItem>
                        <MenuItem value="O-">O-</MenuItem>
                        <MenuItem value="AB+">AB+</MenuItem>
                        <MenuItem value="AB-">AB-</MenuItem>
                      </Select>
                    </FormControl>
                  )}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormField label="Mobile Phone" placeholder="e.g. +91 9876543210" {...register("phone")} errorObj={errors.phone} />
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormField label="Official Email" placeholder="e.g. priya.sharma@school.com" type="email" {...register("email")} errorObj={errors.email} />
              </Grid>

              <Grid item xs={12}>
                <FormField label="Residential Address" placeholder="e.g. Flat 301, Sunshine Heights" {...register("address")} errorObj={errors.address} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormField label="City" placeholder="e.g. New Delhi" {...register("city")} errorObj={errors.city} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormField label="State" placeholder="e.g. Delhi" {...register("state")} errorObj={errors.state} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormField label="Postal Code" placeholder="e.g. 110001" {...register("postalCode")} errorObj={errors.postalCode} />
              </Grid>
            </Grid>
          </Box>

          <Box sx={{ display: modalTab === 1 ? "block" : "none" }}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Controller
                  name="department"
                  control={control}
                  render={({ field }) => (
                    <FormControl fullWidth size="small">
                      <InputLabel>Department</InputLabel>
                      <Select {...field} value={field.value || ""} label="Department">
                        <MenuItem value="">Unassigned</MenuItem>
                        <MenuItem value="Science & Mathematics">Science & Mathematics</MenuItem>
                        <MenuItem value="Languages & Literature">Languages & Literature</MenuItem>
                        <MenuItem value="Social Sciences & Humanities">Social Sciences & Humanities</MenuItem>
                        <MenuItem value="Computer Science & ICT">Computer Science & ICT</MenuItem>
                        <MenuItem value="Physical Education & Sports">Physical Education & Sports</MenuItem>
                        <MenuItem value="Visual & Performing Arts">Visual & Performing Arts</MenuItem>
                      </Select>
                    </FormControl>
                  )}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <Controller
                  name="designation"
                  control={control}
                  render={({ field }) => (
                    <FormControl fullWidth size="small">
                      <InputLabel>Designation</InputLabel>
                      <Select {...field} value={field.value || ""} label="Designation">
                        <MenuItem value="">Unassigned</MenuItem>
                        <MenuItem value="PGT">Post Graduate Teacher (PGT)</MenuItem>
                        <MenuItem value="TGT">Trained Graduate Teacher (TGT)</MenuItem>
                        <MenuItem value="PRT">Primary Teacher (PRT)</MenuItem>
                        <MenuItem value="HOD">Head of Department (HOD)</MenuItem>
                        <MenuItem value="Vice Principal">Vice Principal</MenuItem>
                      </Select>
                    </FormControl>
                  )}
                />
              </Grid>

              <Grid item xs={12} sm={4}>
                <Controller
                  name="employmentType"
                  control={control}
                  render={({ field }) => (
                    <FormControl fullWidth size="small">
                      <InputLabel>Employment Type</InputLabel>
                      <Select {...field} value={field.value || "FULL_TIME"} label="Employment Type">
                        <MenuItem value="FULL_TIME">Permanent Full Time</MenuItem>
                        <MenuItem value="PROBATION">Probationary</MenuItem>
                        <MenuItem value="CONTRACT">Annual Contract</MenuItem>
                        <MenuItem value="PART_TIME">Visiting / Part Time</MenuItem>
                      </Select>
                    </FormControl>
                  )}
                />
              </Grid>

              <Grid item xs={12} sm={4}>
                <Controller
                  name="status"
                  control={control}
                  render={({ field }) => (
                    <FormControl fullWidth size="small">
                      <InputLabel>Status</InputLabel>
                      <Select {...field} value={field.value || "ACTIVE"} label="Status">
                        <MenuItem value="ACTIVE">ACTIVE</MenuItem>
                        <MenuItem value="ON_LEAVE">ON LEAVE</MenuItem>
                        <MenuItem value="INACTIVE">INACTIVE</MenuItem>
                      </Select>
                    </FormControl>
                  )}
                />
              </Grid>

              <Grid item xs={12} sm={4}>
                <FormField label="Years of Experience" type="number" placeholder="e.g. 5" {...register("experienceYears")} errorObj={errors.experienceYears} />
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormField label="Highest Qualification" placeholder="e.g. M.Sc. Physics, B.Ed." {...register("qualification")} errorObj={errors.qualification} />
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormField label="Date of Joining" type="date" InputLabelProps={{ shrink: true }} {...register("joinDate")} errorObj={errors.joinDate} />
              </Grid>

              <Grid item xs={12} sm={4}>
                <FormField label="Emergency Contact Name" placeholder="e.g. Amit Sharma" {...register("emergencyContactName")} errorObj={errors.emergencyContactName} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormField label="Emergency Contact Phone" placeholder="e.g. +91 9811223344" {...register("emergencyContactPhone")} errorObj={errors.emergencyContactPhone} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormField label="Relation" placeholder="e.g. Spouse / Sibling" {...register("emergencyContactRelation")} errorObj={errors.emergencyContactRelation} />
              </Grid>
            </Grid>
          </Box>

          <Box sx={{ display: modalTab === 2 ? "block" : "none" }}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <FormField label="PAN Card Number" placeholder="e.g. ABCDE1234F" {...register("panNumber")} errorObj={errors.panNumber} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormField label="Aadhaar Card UID" placeholder="12-digit UID" {...register("aadhaarNumber")} errorObj={errors.aadhaarNumber} />
              </Grid>

              <Grid item xs={12} sm={4}>
                <FormField label="Bank Name" placeholder="e.g. HDFC Bank" {...register("bankName")} errorObj={errors.bankName} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormField label="Bank Account Number" placeholder="e.g. 50100234567890" {...register("bankAccountNo")} errorObj={errors.bankAccountNo} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormField label="Bank IFSC Code" placeholder="e.g. HDFC0001234" {...register("ifscCode")} errorObj={errors.ifscCode} />
              </Grid>

              {!isEdit && (
                <Grid item xs={12}>
                  <Controller
                    name="createAccount"
                    control={control}
                    render={({ field }) => (
                      <FormControlLabel
                        control={<Checkbox checked={field.value} onChange={(e) => field.onChange(e.target.checked)} />}
                        label="Provision SchoolERP Portal Login Credentials (Teacher@123)"
                      />
                    )}
                  />
                </Grid>
              )}
            </Grid>
          </Box>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2, justifyContent: "space-between" }}>
          <Box sx={{ display: "flex", gap: 1 }}>
            {modalTab > 0 && (
              <Button variant="outlined" onClick={() => setModalTab((prev) => prev - 1)}>
                Previous Step
              </Button>
            )}
            {modalTab < 2 && (
              <Button variant="outlined" onClick={() => setModalTab((prev) => prev + 1)}>
                Next Step
              </Button>
            )}
          </Box>

          <Box sx={{ display: "flex", gap: 1 }}>
            <Button onClick={onClose} variant="text">
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={isSubmitting || mutation.isPending}
              sx={{ borderRadius: 2, px: 3, fontWeight: 700 }}
            >
              {isSubmitting || mutation.isPending ? "Saving..." : isEdit ? "Save Changes" : "Save Faculty Record"}
            </Button>
          </Box>
        </DialogActions>
      </Box>
    </Dialog>
  );
};
