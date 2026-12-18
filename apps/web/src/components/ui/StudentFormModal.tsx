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
  Typography,
  TextField,
} from "@mui/material";
import {
  Person as PersonIcon,
  ContactMail as ContactIcon,
  FamilyRestroom as FamilyIcon,
  MedicalServices as MedicalIcon,
} from "@mui/icons-material";
import { FormField } from "@/components/ui/FormField";
import { useToast } from "@/components/ui/ToastProvider";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { StudentDTO, StudentStatus, ClassSectionDTO } from "@school-erp/shared-types";

const studentSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  middleName: z.string().optional(),
  lastName: z.string().min(1, "Last name is required"),
  admissionNo: z.string().optional(),
  classSectionId: z.string().optional(),
  rollNumber: z.string().optional(),
  dob: z.string().optional(),
  gender: z.string().optional(),
  bloodGroup: z.string().optional(),
  status: z.nativeEnum(StudentStatus).optional(),
  nationality: z.string().optional(),
  religion: z.string().optional(),
  category: z.string().optional(),
  aadhaarNumber: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  postalCode: z.string().optional(),
  guardianName: z.string().optional(),
  guardianRelation: z.string().optional(),
  guardianPhone: z.string().optional(),
  guardianEmail: z.string().email("Invalid email").optional().or(z.literal("")),
  fatherName: z.string().optional(),
  fatherPhone: z.string().optional(),
  fatherOccupation: z.string().optional(),
  motherName: z.string().optional(),
  motherPhone: z.string().optional(),
  motherOccupation: z.string().optional(),
  emergencyContactName: z.string().optional(),
  emergencyContactPhone: z.string().optional(),
  emergencyContactRelation: z.string().optional(),
  medicalConditions: z.string().optional(),
  allergies: z.string().optional(),
});

export type StudentFormValues = z.infer<typeof studentSchema>;

interface StudentFormModalProps {
  open: boolean;
  onClose: () => void;
  student?: StudentDTO | null;
  prefill?: Partial<StudentFormValues>;
  onCreated?: (student: StudentDTO) => void;
}

export const StudentFormModal: React.FC<StudentFormModalProps> = ({
  open,
  onClose,
  student,
  prefill,
  onCreated,
}) => {
  const isEdit = Boolean(student);
  const [formTab, setFormTab] = useState(0);
  const { showSuccess, showError } = useToast();
  const queryClient = useQueryClient();

  const { data: classSecRes } = useQuery({
    queryKey: ["class-sections"],
    queryFn: () => apiClient<ClassSectionDTO[]>("/config/class-sections"),
    enabled: open,
  });

  const classSections = classSecRes?.data || [];

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<StudentFormValues>({
    resolver: zodResolver(studentSchema),
    defaultValues: {
      category: "GENERAL",
      nationality: "Indian",
      gender: "MALE",
      bloodGroup: "O+",
      status: StudentStatus.ACTIVE,
    },
  });

  useEffect(() => {
    if (!open) return;
    setFormTab(0);
    if (student) {
      reset({
        firstName: student.firstName || "",
        middleName: student.middleName || "",
        lastName: student.lastName || "",
        admissionNo: student.admissionNo || "",
        classSectionId: student.classSectionId || "",
        rollNumber: student.rollNumber || "",
        dob: student.dob ? new Date(student.dob).toISOString().split("T")[0] : "",
        gender: student.gender || "MALE",
        bloodGroup: student.bloodGroup || "O+",
        status: (student.status as StudentStatus) || StudentStatus.ACTIVE,
        nationality: student.nationality || "Indian",
        religion: student.religion || "",
        category: student.category || "GENERAL",
        aadhaarNumber: student.aadhaarNumber || "",
        phone: student.phone || "",
        email: student.email || "",
        address: student.address || "",
        city: student.city || "",
        state: student.state || "",
        postalCode: student.postalCode || "",
        guardianName: student.guardianName || "",
        guardianRelation: student.guardianRelation || "",
        guardianPhone: student.guardianPhone || "",
        guardianEmail: student.guardianEmail || "",
        fatherName: student.fatherName || "",
        fatherPhone: student.fatherPhone || "",
        fatherOccupation: student.fatherOccupation || "",
        motherName: student.motherName || "",
        motherPhone: student.motherPhone || "",
        motherOccupation: student.motherOccupation || "",
        emergencyContactName: student.emergencyContactName || "",
        emergencyContactPhone: student.emergencyContactPhone || "",
        emergencyContactRelation: student.emergencyContactRelation || "",
        medicalConditions: student.medicalConditions || "",
        allergies: student.allergies || "",
      });
    } else {
      reset({
        firstName: prefill?.firstName || "",
        middleName: prefill?.middleName || "",
        lastName: prefill?.lastName || "",
        admissionNo: "",
        classSectionId: "",
        rollNumber: "",
        dob: "",
        gender: "MALE",
        bloodGroup: "O+",
        status: StudentStatus.ACTIVE,
        nationality: "Indian",
        religion: "",
        category: "GENERAL",
        aadhaarNumber: "",
        phone: prefill?.phone || "",
        email: prefill?.email || "",
        address: "",
        city: "",
        state: "",
        postalCode: "",
        guardianName: prefill?.guardianName || "",
        guardianRelation: "",
        guardianPhone: prefill?.guardianPhone || "",
        guardianEmail: "",
        fatherName: "",
        fatherPhone: "",
        fatherOccupation: "",
        motherName: "",
        motherPhone: "",
        motherOccupation: "",
        emergencyContactName: "",
        emergencyContactPhone: "",
        emergencyContactRelation: "",
        medicalConditions: "",
        allergies: "",
      });
    }
  }, [open, student, prefill, reset]);

  const mutation = useMutation({
    mutationFn: (values: StudentFormValues) => {
      const cs = classSections.find((c) => c.id === values.classSectionId);
      if (isEdit && student) {
        // Strictly omit immutable admissionNo on edit
        const { admissionNo: _adm, ...editableValues } = values;
        return apiClient<StudentDTO>(`/students/${student.id}`, {
          method: "PUT",
          body: JSON.stringify({
            ...editableValues,
            classSectionId: editableValues.classSectionId || null,
            classId: cs ? cs.className : undefined,
            sectionId: cs ? cs.section : undefined,
          }),
        });
      }
      return apiClient<StudentDTO>("/students", {
        method: "POST",
        body: JSON.stringify({
          ...values,
          classSectionId: values.classSectionId || undefined,
          classId: cs ? cs.className : undefined,
          sectionId: cs ? cs.section : undefined,
        }),
      });
    },
    onSuccess: (res) => {
      if (!res.success || !res.data) {
        showError(res.error, isEdit ? "Failed to update student profile" : "Enrollment failed");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["students"] });
      if (student?.id) {
        queryClient.invalidateQueries({ queryKey: ["student", student.id] });
        queryClient.invalidateQueries({ queryKey: ["student-history", student.id] });
      }
      showSuccess(isEdit ? "Student profile updated successfully." : "Student enrolled successfully.");
      onClose();
      if (!isEdit && onCreated) onCreated(res.data);
    },
    onError: (err) => showError(err, isEdit ? "Failed to update student" : "Failed to enroll student"),
  });

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle sx={{ fontWeight: 800, pb: 1 }}>
        {isEdit ? `Edit Student Profile — ${student?.firstName} ${student?.lastName}` : "Enroll New Student"}
      </DialogTitle>
      <Box sx={{ borderBottom: 1, borderColor: "divider", px: 3 }}>
        <Tabs value={formTab} onChange={(_, val) => setFormTab(val)} variant="scrollable" scrollButtons="auto">
          <Tab icon={<PersonIcon fontSize="small" />} iconPosition="start" label="Academic & Personal" />
          <Tab icon={<ContactIcon fontSize="small" />} iconPosition="start" label="Contact & Demographics" />
          <Tab icon={<FamilyIcon fontSize="small" />} iconPosition="start" label="Parents & Guardian" />
          <Tab icon={<MedicalIcon fontSize="small" />} iconPosition="start" label="Health & Emergency" />
        </Tabs>
      </Box>

      <Box component="form" onSubmit={handleSubmit((vals) => mutation.mutate(vals))}>
        <DialogContent sx={{ p: 3 }}>
          <Box sx={{ display: formTab === 0 ? "block" : "none" }}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={4}>
                <FormField label="First Name *" placeholder="e.g. Aarav" {...register("firstName")} errorObj={errors.firstName} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormField label="Middle Name" placeholder="e.g. Kumar" {...register("middleName")} errorObj={errors.middleName} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormField label="Last Name *" placeholder="e.g. Sharma" {...register("lastName")} errorObj={errors.lastName} />
              </Grid>

              <Grid item xs={12} sm={6}>
                <Controller
                  name="classSectionId"
                  control={control}
                  render={({ field }) => (
                    <FormControl fullWidth size="small">
                      <InputLabel>Enrolled Class & Section</InputLabel>
                      <Select {...field} value={field.value || ""} label="Enrolled Class & Section">
                        <MenuItem value="">Unassigned</MenuItem>
                        {classSections.map((cs) => (
                          <MenuItem key={cs.id} value={cs.id}>
                            {cs.className} - Section {cs.section}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  )}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormField label="Roll Number" placeholder="e.g. 101" {...register("rollNumber")} errorObj={errors.rollNumber} />
              </Grid>

              <Grid item xs={12} sm={6}>
                {isEdit ? (
                  <TextField
                    fullWidth
                    size="small"
                    label="Admission No (Immutable)"
                    value={student?.admissionNo || ""}
                    disabled
                    helperText="Permanent identifier; cannot be modified"
                  />
                ) : (
                  <FormField
                    label="Admission No (Auto-generated if empty)"
                    placeholder="e.g. ADM-2026-0001"
                    {...register("admissionNo")}
                    errorObj={errors.admissionNo}
                  />
                )}
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormField label="Date of Birth" type="date" InputLabelProps={{ shrink: true }} {...register("dob")} errorObj={errors.dob} />
              </Grid>

              <Grid item xs={12} sm={isEdit ? 4 : 6}>
                <Controller
                  name="gender"
                  control={control}
                  render={({ field }) => (
                    <FormControl fullWidth size="small">
                      <InputLabel>Gender</InputLabel>
                      <Select {...field} value={field.value || "MALE"} label="Gender">
                        <MenuItem value="MALE">Male</MenuItem>
                        <MenuItem value="FEMALE">Female</MenuItem>
                        <MenuItem value="OTHER">Other</MenuItem>
                      </Select>
                    </FormControl>
                  )}
                />
              </Grid>

              <Grid item xs={12} sm={isEdit ? 4 : 6}>
                <Controller
                  name="bloodGroup"
                  control={control}
                  render={({ field }) => (
                    <FormControl fullWidth size="small">
                      <InputLabel>Blood Group</InputLabel>
                      <Select {...field} value={field.value || "O+"} label="Blood Group">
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

              {isEdit && (
                <Grid item xs={12} sm={4}>
                  <Controller
                    name="status"
                    control={control}
                    render={({ field }) => (
                      <FormControl fullWidth size="small">
                        <InputLabel>Enrollment Status</InputLabel>
                        <Select {...field} value={field.value || StudentStatus.ACTIVE} label="Enrollment Status">
                          <MenuItem value={StudentStatus.ACTIVE}>ACTIVE</MenuItem>
                          <MenuItem value={StudentStatus.ALUMNI}>ALUMNI</MenuItem>
                          <MenuItem value={StudentStatus.TRANSFERRED}>TRANSFERRED</MenuItem>
                          <MenuItem value={StudentStatus.DROPPED}>DROPPED</MenuItem>
                        </Select>
                      </FormControl>
                    )}
                  />
                </Grid>
              )}
            </Grid>
          </Box>

          <Box sx={{ display: formTab === 1 ? "block" : "none" }}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <FormField label="Aadhaar / National ID No" placeholder="12-digit UID" {...register("aadhaarNumber")} errorObj={errors.aadhaarNumber} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Controller
                  name="category"
                  control={control}
                  render={({ field }) => (
                    <FormControl fullWidth size="small">
                      <InputLabel>Category</InputLabel>
                      <Select {...field} value={field.value || "GENERAL"} label="Category">
                        <MenuItem value="GENERAL">General</MenuItem>
                        <MenuItem value="OBC">OBC</MenuItem>
                        <MenuItem value="SC">SC</MenuItem>
                        <MenuItem value="ST">ST</MenuItem>
                        <MenuItem value="EWS">EWS</MenuItem>
                      </Select>
                    </FormControl>
                  )}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormField label="Nationality" placeholder="e.g. Indian" {...register("nationality")} errorObj={errors.nationality} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormField label="Religion" placeholder="e.g. Hindu / Muslim / Christian" {...register("religion")} errorObj={errors.religion} />
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormField label="Student Mobile Phone" placeholder="e.g. +91 9876543210" {...register("phone")} errorObj={errors.phone} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormField label="Student Email" placeholder="e.g. aarav@example.com" {...register("email")} errorObj={errors.email} />
              </Grid>

              <Grid item xs={12}>
                <FormField label="Residential Street Address" placeholder="e.g. House No. 42, Civil Lines" {...register("address")} errorObj={errors.address} />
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

          <Box sx={{ display: formTab === 2 ? "block" : "none" }}>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <Typography variant="subtitle2" fontWeight={700} color="primary.main">
                  Father's Information
                </Typography>
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormField label="Father's Name" placeholder="e.g. Rajesh Sharma" {...register("fatherName")} errorObj={errors.fatherName} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormField label="Father's Phone" placeholder="e.g. +91 9811223344" {...register("fatherPhone")} errorObj={errors.fatherPhone} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormField label="Father's Occupation" placeholder="e.g. Engineer" {...register("fatherOccupation")} errorObj={errors.fatherOccupation} />
              </Grid>

              <Grid item xs={12}>
                <Typography variant="subtitle2" fontWeight={700} color="primary.main" sx={{ mt: 1 }}>
                  Mother's Information
                </Typography>
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormField label="Mother's Name" placeholder="e.g. Sunita Sharma" {...register("motherName")} errorObj={errors.motherName} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormField label="Mother's Phone" placeholder="e.g. +91 9822334455" {...register("motherPhone")} errorObj={errors.motherPhone} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormField label="Mother's Occupation" placeholder="e.g. Teacher" {...register("motherOccupation")} errorObj={errors.motherOccupation} />
              </Grid>

              <Grid item xs={12}>
                <Typography variant="subtitle2" fontWeight={700} color="primary.main" sx={{ mt: 1 }}>
                  Primary Guardian & Communications
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormField label="Guardian Name" placeholder="e.g. Rajesh Sharma" {...register("guardianName")} errorObj={errors.guardianName} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormField label="Guardian Relation" placeholder="e.g. Father / Mother / Uncle" {...register("guardianRelation")} errorObj={errors.guardianRelation} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormField label="Guardian Phone" placeholder="e.g. +91 9811223344" {...register("guardianPhone")} errorObj={errors.guardianPhone} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormField label="Guardian Email" placeholder="e.g. guardian@example.com" {...register("guardianEmail")} errorObj={errors.guardianEmail} />
              </Grid>
            </Grid>
          </Box>

          <Box sx={{ display: formTab === 3 ? "block" : "none" }}>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <Typography variant="subtitle2" fontWeight={700} color="error.main">
                  Emergency Contact Person
                </Typography>
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormField label="Emergency Contact Name" placeholder="e.g. Dr. Amit Verma" {...register("emergencyContactName")} errorObj={errors.emergencyContactName} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormField label="Emergency Phone" placeholder="e.g. +91 9999888877" {...register("emergencyContactPhone")} errorObj={errors.emergencyContactPhone} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormField label="Relation to Student" placeholder="e.g. Family Doctor / Uncle" {...register("emergencyContactRelation")} errorObj={errors.emergencyContactRelation} />
              </Grid>

              <Grid item xs={12}>
                <Typography variant="subtitle2" fontWeight={700} color="primary.main" sx={{ mt: 1 }}>
                  Medical Conditions & Allergy Records
                </Typography>
              </Grid>
              <Grid item xs={12}>
                <FormField
                  label="Medical Conditions / Chronic Illness"
                  placeholder="e.g. Asthma, Diabetes, or None"
                  multiline
                  rows={2}
                  {...register("medicalConditions")}
                  errorObj={errors.medicalConditions}
                />
              </Grid>
              <Grid item xs={12}>
                <FormField
                  label="Known Allergies (Food or Drug)"
                  placeholder="e.g. Peanut allergy, Penicillin, or None"
                  multiline
                  rows={2}
                  {...register("allergies")}
                  errorObj={errors.allergies}
                />
              </Grid>
            </Grid>
          </Box>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2, justifyContent: "space-between" }}>
          <Box sx={{ display: "flex", gap: 1 }}>
            {formTab > 0 && (
              <Button variant="outlined" onClick={() => setFormTab((prev) => prev - 1)}>
                Previous Step
              </Button>
            )}
            {formTab < 3 && (
              <Button variant="outlined" onClick={() => setFormTab((prev) => prev + 1)}>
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
              {isSubmitting || mutation.isPending
                ? "Saving..."
                : isEdit
                ? "Save Changes"
                : "Complete Enrollment"}
            </Button>
          </Box>
        </DialogActions>
      </Box>
    </Dialog>
  );
};
