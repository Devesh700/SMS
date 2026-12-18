"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Chip,
  CircularProgress,
  Container,
  Paper,
  Divider,
  Grid,
  Button,
} from "@mui/material";
import {
  VerifiedUser as VerifiedIcon,
  Cancel as ErrorIcon,
  School as SchoolIcon,
  Print as PrintIcon,
  Share as ShareIcon,
  CheckCircle as ValidCheckIcon,
} from "@mui/icons-material";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { QRCodeSVG } from "qrcode.react";

function VerifyStudentContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const { data: verifyRes, isLoading, isError } = useQuery({
    queryKey: ["verify-student", token],
    queryFn: () => apiClient<any>(`/students/verify/${token}`),
    enabled: Boolean(token),
  });

  const verifiedData = verifyRes?.data;
  const isVerified = verifyRes?.success && verifiedData;

  if (!token) {
    return (
      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Card variant="outlined" sx={{ borderRadius: 4, textAlign: "center", p: 4, boxShadow: "0 10px 25px -5px rgba(0,0,0,0.1)" }}>
          <ErrorIcon sx={{ fontSize: 64, color: "error.main", mb: 2 }} />
          <Typography variant="h5" fontWeight={800} gutterBottom>
            Invalid Verification Request
          </Typography>
          <Typography variant="body2" color="text.secondary">
            No enrollment token was provided in the URL. Please scan the official student QR code or verify the link provided.
          </Typography>
        </Card>
      </Container>
    );
  }

  if (isLoading) {
    return (
      <Container maxWidth="sm" sx={{ py: 10, textAlign: "center" }}>
        <CircularProgress size={50} />
        <Typography variant="h6" fontWeight={700} sx={{ mt: 3, color: "#1e293b" }}>
          Verifying Student Enrollment Token...
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Checking cryptographic token against official school registry.
        </Typography>
      </Container>
    );
  }

  if (isError || !isVerified) {
    return (
      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Card variant="outlined" sx={{ borderRadius: 4, textAlign: "center", p: 4, border: "2px solid #ef4444" }}>
          <ErrorIcon sx={{ fontSize: 64, color: "#ef4444", mb: 2 }} />
          <Typography variant="h5" fontWeight={800} color="#b91c1c" gutterBottom>
            Verification Failed
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            The enrollment token <strong>{token}</strong> could not be authenticated. It may be expired, revoked, or non-existent in our institutional records.
          </Typography>
          <Chip label="AUTHENTICITY NOT CONFIRMED" color="error" sx={{ fontWeight: 800 }} />
        </Card>
      </Container>
    );
  }

  const currentUrl = typeof window !== "undefined" ? window.location.href : "";

  return (
    <Container maxWidth="sm" sx={{ py: 6 }}>
      <Paper
        elevation={0}
        variant="outlined"
        sx={{
          borderRadius: 4,
          overflow: "hidden",
          border: "2px solid #10b981",
          boxShadow: "0 20px 25px -5px rgba(16, 185, 129, 0.1), 0 8px 10px -6px rgba(16, 185, 129, 0.1)",
        }}
      >
        {/* Header Banner */}
        <Box
          sx={{
            bgcolor: "#059669",
            color: "#ffffff",
            p: 3,
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 1,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <SchoolIcon sx={{ fontSize: 28 }} />
            <Typography variant="h6" fontWeight={800}>
              {verifiedData.schoolName}
            </Typography>
          </Box>
          <Chip
            icon={<ValidCheckIcon sx={{ "&&": { color: "#ffffff" } }} />}
            label="OFFICIALLY VERIFIED STUDENT RECORD"
            sx={{
              bgcolor: "rgba(255, 255, 255, 0.2)",
              color: "#ffffff",
              fontWeight: 800,
              fontSize: "0.75rem",
              letterSpacing: 0.5,
            }}
          />
        </Box>

        {/* Content Body */}
        <Box sx={{ p: 4 }}>
          {/* QR Code and Student Primary Name */}
          <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", mb: 3, textAlign: "center" }}>
            <Box
              sx={{
                p: 1.5,
                borderRadius: 3,
                bgcolor: "#ffffff",
                border: "2px dashed #059669",
                display: "inline-block",
                mb: 2,
              }}
            >
              <QRCodeSVG value={currentUrl} size={150} level="H" includeMargin />
            </Box>
            <Typography variant="h5" fontWeight={800} color="#0f172a">
              {verifiedData.fullName}
            </Typography>
            <Typography variant="body2" color="#64748b" fontWeight={600}>
              Admission No: {verifiedData.admissionNo}
            </Typography>
            <Chip
              label={verifiedData.status || "ACTIVE"}
              color="success"
              size="small"
              sx={{ fontWeight: 700, mt: 1 }}
            />
          </Box>

          <Divider sx={{ my: 2 }} />

          {/* Student Attribute Grid */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={6}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                ENROLLED CLASS / GRADE
              </Typography>
              <Typography variant="body1" fontWeight={700} color="#0f172a">
                {verifiedData.className}
              </Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                BLOOD GROUP
              </Typography>
              <Typography variant="body1" fontWeight={700} color="#0f172a">
                {verifiedData.bloodGroup || "Not Listed"}
              </Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                PARENT / GUARDIAN
              </Typography>
              <Typography variant="body1" fontWeight={600} color="#0f172a">
                {verifiedData.guardianName || "-"}
              </Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                CONTACT PHONE
              </Typography>
              <Typography variant="body1" fontWeight={600} color="#0f172a">
                {verifiedData.guardianPhone || "-"}
              </Typography>
            </Grid>
            <Grid item xs={12}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                DIGITAL TOKEN STAMP
              </Typography>
              <Typography variant="body2" sx={{ fontFamily: "monospace", bgcolor: "#f8fafc", p: 1, borderRadius: 1.5, wordBreak: "break-all" }}>
                {verifiedData.enrollmentToken}
              </Typography>
            </Grid>
          </Grid>

          <Box sx={{ display: "flex", gap: 2, justifyContent: "center" }}>
            <Button
              variant="outlined"
              startIcon={<PrintIcon />}
              onClick={() => window.print()}
              sx={{ borderRadius: 2, fontWeight: 700, textTransform: "none" }}
            >
              Print Verification Card
            </Button>
          </Box>
        </Box>
      </Paper>
    </Container>
  );
}

export default function VerifyStudentPage() {
  return (
    <Suspense fallback={<Box sx={{ p: 4, textAlign: "center" }}>Loading verification portal...</Box>}>
      <VerifyStudentContent />
    </Suspense>
  );
}
