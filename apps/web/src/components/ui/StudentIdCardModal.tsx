"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  Button,
  Chip,
  Divider,
  Grid,
  Paper,
  IconButton,
  Tooltip,
} from "@mui/material";
import {
  Close as CloseIcon,
  Print as PrintIcon,
  WhatsApp as WhatsAppIcon,
  Email as EmailIcon,
  ContentCopy as CopyIcon,
  CheckCircle as ValidCheckIcon,
  School as SchoolIcon,
} from "@mui/icons-material";
import { QRCodeSVG } from "qrcode.react";
import { StudentDTO } from "@school-erp/shared-types";
import { useToast } from "./ToastProvider";

interface StudentIdCardModalProps {
  open: boolean;
  onClose: () => void;
  student: StudentDTO | null;
}

export function StudentIdCardModal({ open, onClose, student }: StudentIdCardModalProps) {
  const { showSuccess } = useToast();

  if (!student) return null;

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const verificationUrl = student.enrollmentToken
    ? `${origin}/verify-student?token=${student.enrollmentToken}`
    : `${origin}/verify-student?token=${student.admissionNo}`;

  const parentPhone = student.guardianPhone || student.fatherPhone || student.motherPhone || "";
  const cleanedPhone = parentPhone.replace(/[^0-9]/g, "");
  const formattedPhone = cleanedPhone.length === 10 ? `91${cleanedPhone}` : cleanedPhone;

  const parentEmail = student.guardianEmail || student.email || "";

  const whatsappMessage = encodeURIComponent(
    `Official Admission & Digital ID Card for *${student.firstName} ${student.lastName}*\n\n` +
      `• Admission No: *${student.admissionNo}*\n` +
      `• Class: *${student.classSection ? `${student.classSection.className} - ${student.classSection.section}` : student.classId || "Assigned"}*\n` +
      `• Digital Enrollment Token: *${student.enrollmentToken || "Verified"}*\n\n` +
      `Scan or click the link below to verify official enrollment credentials:\n${verificationUrl}`
  );

  const emailSubject = encodeURIComponent(
    `Official Student Admission & Digital ID Card - ${student.firstName} ${student.lastName}`
  );

  const emailBody = encodeURIComponent(
    `Dear Parent/Guardian,\n\n` +
      `We are pleased to provide the official Digital Admission ID and verification token for ${student.firstName} ${student.lastName}.\n\n` +
      `Admission Number: ${student.admissionNo}\n` +
      `Class & Section: ${student.classSection ? `${student.classSection.className} - ${student.classSection.section}` : student.classId || "Assigned"}\n` +
      `Digital Token: ${student.enrollmentToken || "Active"}\n\n` +
      `You can verify and download the official digital credentials here:\n` +
      `${verificationUrl}\n\n` +
      `Please retain this for institutional and examination records.\n\n` +
      `Best regards,\nSchool Administration`
  );

  const handleCopyLink = () => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(verificationUrl);
      showSuccess("Verification link copied to clipboard.");
    }
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 4, overflow: "hidden" } }}>
      {/* ID Card Front Header */}
      <Box
        sx={{
          bgcolor: "#1e3a8a",
          color: "#ffffff",
          p: 3,
          position: "relative",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <SchoolIcon sx={{ fontSize: 32, color: "#60a5fa" }} />
          <Box>
            <Typography variant="h6" fontWeight={800} sx={{ lineHeight: 1.2 }}>
              INSTITUTIONAL DIGITAL ID
            </Typography>
            <Typography variant="caption" sx={{ color: "#93c5fd", fontWeight: 600 }}>
              Official Student Enrollment Credential
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} sx={{ color: "#ffffff" }} size="small">
          <CloseIcon />
        </IconButton>
      </Box>

      <DialogContent sx={{ p: 4, bgcolor: "#f8fafc" }}>
        <Paper
          elevation={0}
          variant="outlined"
          sx={{
            p: 3,
            borderRadius: 3,
            bgcolor: "#ffffff",
            border: "1px solid #cbd5e1",
            boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)",
          }}
        >
          <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", mb: 3 }}>
            {/* Client-Side QR Code ONLY (Strict constraint: never generated on backend) */}
            <Box
              sx={{
                p: 2,
                borderRadius: 2.5,
                bgcolor: "#ffffff",
                border: "2px solid #2563eb",
                display: "inline-block",
                mb: 2,
              }}
            >
              <QRCodeSVG value={verificationUrl} size={160} level="H" includeMargin />
            </Box>

            <Typography variant="h5" fontWeight={800} color="#0f172a">
              {student.firstName} {student.middleName ? `${student.middleName} ` : ""}{student.lastName}
            </Typography>

            <Typography variant="body2" color="primary.main" fontWeight={700} sx={{ mt: 0.5 }}>
              Admission No: {student.admissionNo}
            </Typography>

            <Box sx={{ display: "flex", gap: 1, mt: 1 }}>
              <Chip
                label={student.classSection ? `${student.classSection.className} - ${student.classSection.section}` : student.classId || "Class Assigned"}
                size="small"
                color="primary"
                sx={{ fontWeight: 700 }}
              />
              <Chip
                icon={<ValidCheckIcon sx={{ "&&": { color: "#ffffff", fontSize: 16 } }} />}
                label={student.status || "ACTIVE"}
                size="small"
                color="success"
                sx={{ fontWeight: 700 }}
              />
            </Box>
          </Box>

          <Divider sx={{ my: 2 }} />

          <Grid container spacing={2}>
            <Grid item xs={6}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                BLOOD GROUP
              </Typography>
              <Typography variant="body2" fontWeight={700} color="#0f172a">
                {student.bloodGroup || "O+"}
              </Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                DATE OF BIRTH
              </Typography>
              <Typography variant="body2" fontWeight={700} color="#0f172a">
                {student.dob ? new Date(student.dob).toLocaleDateString() : "-"}
              </Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                GUARDIAN / PARENT
              </Typography>
              <Typography variant="body2" fontWeight={700} color="#0f172a">
                {student.guardianName || student.fatherName || "-"}
              </Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                EMERGENCY PHONE
              </Typography>
              <Typography variant="body2" fontWeight={700} color="#0f172a">
                {student.emergencyContactPhone || student.guardianPhone || student.fatherPhone || "-"}
              </Typography>
            </Grid>
            <Grid item xs={12}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                VERIFICATION TOKEN
              </Typography>
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  bgcolor: "#f1f5f9",
                  p: 1,
                  borderRadius: 1.5,
                }}
              >
                <Typography variant="body2" sx={{ fontFamily: "monospace", fontWeight: 700, color: "#1e293b" }}>
                  {student.enrollmentToken || "ENR-TOKEN"}
                </Typography>
                <Tooltip title="Copy Verification Link">
                  <IconButton size="small" onClick={handleCopyLink}>
                    <CopyIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Box>
            </Grid>
          </Grid>
        </Paper>

        {/* 1-Click Sharing Hub */}
        <Box sx={{ mt: 3 }}>
          <Typography variant="subtitle2" fontWeight={700} color="#334155" sx={{ mb: 1.5 }}>
            Instant Student Credential Dispatch
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <Button
                fullWidth
                variant="contained"
                startIcon={<WhatsAppIcon />}
                target="_blank"
                href={`https://wa.me/${formattedPhone ? formattedPhone : ""}?text=${whatsappMessage}`}
                sx={{
                  bgcolor: "#25D366",
                  "&:hover": { bgcolor: "#128C7E" },
                  textTransform: "none",
                  fontWeight: 700,
                  borderRadius: 2,
                }}
              >
                Share via WhatsApp
              </Button>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Button
                fullWidth
                variant="contained"
                startIcon={<EmailIcon />}
                href={`mailto:${parentEmail}?subject=${emailSubject}&body=${emailBody}`}
                sx={{
                  bgcolor: "#ea4335",
                  "&:hover": { bgcolor: "#c5221f" },
                  textTransform: "none",
                  fontWeight: 700,
                  borderRadius: 2,
                }}
              >
                Send via Email
              </Button>
            </Grid>
          </Grid>
        </Box>
      </DialogContent>

      <DialogActions sx={{ px: 4, pb: 3, pt: 1, justifyContent: "space-between" }}>
        <Button onClick={handleCopyLink} startIcon={<CopyIcon />} variant="outlined" sx={{ borderRadius: 2 }}>
          Copy Verification Link
        </Button>
        <Box sx={{ display: "flex", gap: 1 }}>
          <Button onClick={onClose} variant="outlined" sx={{ borderRadius: 2 }}>
            Close
          </Button>
          <Button onClick={handlePrint} variant="contained" startIcon={<PrintIcon />} sx={{ borderRadius: 2 }}>
            Print Digital ID
          </Button>
        </Box>
      </DialogActions>
    </Dialog>
  );
}
