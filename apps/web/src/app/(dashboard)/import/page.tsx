"use client";

import React, { useState } from "react";
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  Grid,
  Paper,
  Divider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Stepper,
  Step,
  StepLabel,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  LinearProgress,
  Alert,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import {
  CloudUpload as UploadIcon,
  CheckCircle as CheckIcon,
  Download as DownloadIcon,
  History as HistoryIcon,
  Warning as WarningIcon,
  ErrorOutline as ErrorIcon,
  AutoFixHigh as CleanIcon,
} from "@mui/icons-material";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable, Column } from "@/components/ui/DataTable";
import { useToast } from "@/components/ui/ToastProvider";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { ImportJobDTO } from "@school-erp/shared-types";

const WIZARD_STEPS = ["1. Upload", "2. Map Columns", "3. Preview & Validate", "4. Dry Run Review", "5. Confirm Import", "6. Summary"];

const MODULE_FIELDS: Record<string, Array<{ key: string; label: string; required?: boolean }>> = {
  student: [
    { key: "firstName", label: "First Name", required: true },
    { key: "lastName", label: "Last Name" },
    { key: "admissionNo", label: "Admission Number", required: true },
    { key: "guardianName", label: "Guardian Name" },
    { key: "guardianPhone", label: "Guardian Phone" },
    { key: "gender", label: "Gender" },
  ],
  teacher: [
    { key: "firstName", label: "First Name", required: true },
    { key: "lastName", label: "Last Name" },
    { key: "qualification", label: "Qualification (Degree)" },
    { key: "email", label: "Email Address" },
  ],
  book: [
    { key: "title", label: "Book Title", required: true },
    { key: "author", label: "Author" },
    { key: "isbn", label: "ISBN / Book Code" },
    { key: "totalCopies", label: "Total Copies" },
  ],
  enquiry: [
    { key: "applicantName", label: "Applicant Name", required: true },
    { key: "phone", label: "Contact Phone", required: true },
    { key: "source", label: "Source Channel" },
  ],
};

const SAMPLE_MESSY_CSV = `Full Name, Adm. No., Parent Contact No., Qualification / Degree
"Alexander Hamilton", ADM-9001, "9876543210 x2", phd
"beatrix potter", ADM-9002, "+91 98765 43211", M.Sc.
"Alexander Hamilton", ADM-9001, "9876543210", Ph.D.
"Invalid Row Student", , "invalid_phone", BEd`;

export default function ImportPage() {
  const { showSuccess, showError, showInfo } = useToast();
  const queryClient = useQueryClient();

  const [activeStep, setActiveStep] = useState(0);
  const [module, setModule] = useState<string>("student");
  const [rawCsv, setRawCsv] = useState<string>(SAMPLE_MESSY_CSV);

  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [validationReport, setValidationReport] = useState<any>(null);
  const [executionSummary, setExecutionSummary] = useState<any>(null);
  const [splitFullNameNotice, setSplitFullNameNotice] = useState<boolean>(false);
  const [selectedJobErrors, setSelectedJobErrors] = useState<{ jobId: string; rows: any[] } | null>(null);

  const { data: jobsRes, isLoading: loadingJobs } = useQuery({
    queryKey: ["import-jobs"],
    queryFn: () => apiClient<ImportJobDTO[]>("/import/jobs"),
  });

  const jobs = jobsRes?.data || [];

  // Step 1: Upload & Parse
  const initJobMutation = useMutation({
    mutationFn: () =>
      apiClient<{ job: ImportJobDTO; headers: string[]; suggestedMapping: Record<string, string>; splitFullNameDetected: boolean }>(
        "/import/jobs",
        {
          method: "POST",
          body: JSON.stringify({ module, rawCsv }),
        }
      ),
    onSuccess: (res) => {
      if (!res?.success || !res.data) {
        showError(res?.error, "Failed to parse CSV upload");
        return;
      }
      setActiveJobId(res.data.job.id);
      setHeaders(res.data.headers || []);
      setMapping(res.data.suggestedMapping || {});
      setSplitFullNameNotice(Boolean(res.data.splitFullNameDetected));
      setActiveStep(1);
      showInfo("File parsed successfully with fuzzy header auto-mapping applied.");
    },
    onError: (err) => showError(err, "Failed to parse CSV upload"),
  });

  // Step 2: Set Mapping & Trigger Dry Run
  const mapColumnsMutation = useMutation({
    mutationFn: () =>
      apiClient(`/import/jobs/mapping`, {
        method: "POST",
        body: JSON.stringify({ jobId: activeJobId, mapping }),
      }),
    onSuccess: async (res) => {
      if (!res?.success) {
        showError(res?.error, "Failed to save column mapping");
        return;
      }
      const valRes = await apiClient<any>(`/import/jobs/${activeJobId}/validate`);
      if (valRes.success) {
        setValidationReport(valRes.data);
        setActiveStep(2);
      } else {
        showError(valRes.error, "Validation dry-run failed");
      }
    },
    onError: (err) => showError(err, "Failed to save column mapping"),
  });

  // Step 5: Execute Import
  const executeImportMutation = useMutation({
    mutationFn: () =>
      apiClient<any>(`/import/jobs/execute`, {
        method: "POST",
        body: JSON.stringify({ jobId: activeJobId }),
      }),
    onSuccess: (res) => {
      if (!res?.success) {
        showError(res?.error, "Batch import execution failed");
        return;
      }
      setExecutionSummary(res.data || null);
      queryClient.invalidateQueries({ queryKey: ["import-jobs"] });
      showSuccess("Bulk data import completed successfully.");
      setActiveStep(5);
    },
    onError: (err) => showError(err, "Batch import execution encountered errors"),
  });

  // Export CSV Error & Warning Report
  const handleDownloadReport = () => {
    if (!validationReport || !validationReport.errors) return;

    const errorRows = (validationReport.errors || []).map((e: any) => `${e.row},"${e.column}","ERROR","${e.message}"`);
    const warningRows = (validationReport.warnings || []).map((w: any) => `${w.row},"${w.column}","WARNING","${w.message}"`);
    const csvContent =
      "data:text/csv;charset=utf-8," + ["Line Number,Field,Severity,Message"].concat(errorRows, warningRows).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `import_validation_report_${activeJobId}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const parseJobErrorReport = (raw?: string | null): any[] => {
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const handleDownloadJobErrors = (jobId: string, rows: any[]) => {
    const lines = rows.map((r: any) => `${r.row ?? ""},"${String(r.message || r.error || "").replace(/"/g, '""')}"`);
    const csvContent = "data:text/csv;charset=utf-8," + ["Row,Message"].concat(lines).join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `import_errors_${jobId}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const jobHistoryColumns: Column<ImportJobDTO>[] = [
    { id: "module", label: "Module", minWidth: 110, format: (val) => String(val).toUpperCase() },
    {
      id: "status",
      label: "Status",
      minWidth: 130,
      format: (val) => (
        <Chip
          label={val}
          color={val === "COMPLETED" ? "success" : val === "FAILED" ? "error" : "primary"}
          size="small"
          sx={{ fontWeight: 700 }}
        />
      ),
    },
    { id: "totalRows", label: "Total Rows", format: (val) => val ?? "-" },
    { id: "successRows", label: "Imported Rows", format: (val) => val ?? "-" },
    { id: "failedRows", label: "Failed Rows", format: (val) => val ?? "-" },
    {
      id: "createdAt",
      label: "Date",
      minWidth: 150,
      format: (val) => new Date(val).toLocaleString("en-IN"),
    },
    {
      id: "errorReportUrl",
      label: "Error Report",
      minWidth: 150,
      format: (val, row) => {
        const parsed = parseJobErrorReport(val);
        if (parsed.length === 0 && (!row.failedRows || row.failedRows === 0)) {
          return <Typography variant="caption" color="text.secondary">None</Typography>;
        }
        if (parsed.length === 0) {
          return <Typography variant="caption" color="error.main">{row.failedRows} failed</Typography>;
        }
        return (
          <Button
            size="small"
            variant="outlined"
            color="error"
            onClick={() => setSelectedJobErrors({ jobId: row.id, rows: parsed })}
          >
            View Errors ({parsed.length})
          </Button>
        );
      },
    },
  ];

  return (
    <DashboardLayout>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
        <PageHeader
          title="Resilient Generic Data Import Engine"
          subtitle="Guided 6-step import wizard with fuzzy auto-mapping, value cleaning, and partial import validation."
        />

        {/* Stepper Progress */}
        <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
          <Stepper activeStep={activeStep} alternativeLabel>
            {WIZARD_STEPS.map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>
        </Paper>

        {/* Step 1: Upload & CSV Input */}
        {activeStep === 0 && (
          <Card variant="outlined">
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" fontWeight={700} gutterBottom>
                Step 1 — Select Target Module & Upload Source File
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Upload an Excel/CSV file or paste raw CSV content. Header names will be fuzzy-matched automatically.
              </Typography>

              <Grid container spacing={3}>
                <Grid item xs={12} md={4}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Target ERP Module</InputLabel>
                    <Select value={module} label="Target ERP Module" onChange={(e) => setModule(e.target.value)}>
                      <MenuItem value="student">Student Directory</MenuItem>
                      <MenuItem value="teacher">Teacher & Staff Registry</MenuItem>
                      <MenuItem value="book">Library Book Catalog</MenuItem>
                      <MenuItem value="enquiry">Admissions Pipeline</MenuItem>
                    </Select>
                  </FormControl>

                  <Box sx={{ mt: 3, p: 2, bgcolor: "#f8fafc", borderRadius: 2, border: "1px dashed #cbd5e1" }}>
                    <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                      Supported File Formats
                    </Typography>
                    <Typography variant="caption" color="text.secondary" paragraph>
                      CSV, TSV, XLSX exports with headers. Handles trailing spaces, inconsistent casing, unescaped commas, and phone numbers.
                    </Typography>
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<UploadIcon />}
                      onClick={() => setRawCsv(SAMPLE_MESSY_CSV)}
                    >
                      Load Messy Sample CSV
                    </Button>
                  </Box>
                </Grid>

                <Grid item xs={12} md={8}>
                  <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                    Raw CSV Content / File Content
                  </Typography>
                  <TextField
                    multiline
                    rows={8}
                    fullWidth
                    value={rawCsv}
                    onChange={(e) => setRawCsv(e.target.value)}
                    placeholder="Paste CSV data here..."
                    sx={{ fontFamily: "monospace", fontSize: "0.85rem" }}
                  />

                  <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 2 }}>
                    <Button
                      variant="contained"
                      startIcon={<UploadIcon />}
                      onClick={() => initJobMutation.mutate()}
                      disabled={!rawCsv.trim() || initJobMutation.isPending}
                    >
                      {initJobMutation.isPending ? "Parsing CSV..." : "Parse & Auto-Map Headers"}
                    </Button>
                  </Box>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Header Column Mapping */}
        {activeStep === 1 && (
          <Card variant="outlined">
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" fontWeight={700} gutterBottom>
                Step 2 — Map Source Columns to System Fields
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Fuzzy matching has auto-suggested field mappings below. You can manually override any column selection.
              </Typography>

              {splitFullNameNotice && (
                <Alert severity="info" sx={{ mb: 3 }}>
                  💡 <strong>Single Full Name Column Detected:</strong> Both First Name and Last Name have been auto-mapped to your single name column. The import engine will automatically split full names into First Name and Last Name during processing.
                </Alert>
              )}

              <Grid container spacing={2}>
                {(MODULE_FIELDS[module] || []).map((field) => (
                  <Grid item xs={12} sm={6} md={4} key={field.key}>
                    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                      <Typography variant="subtitle2" fontWeight={700} color="primary.main">
                        {field.label} {field.required && "*"}
                      </Typography>

                      <FormControl fullWidth size="small" sx={{ mt: 1.5 }}>
                        <InputLabel>Source CSV Header</InputLabel>
                        <Select
                          value={mapping[field.key] || ""}
                          label="Source CSV Header"
                          onChange={(e) => setMapping({ ...mapping, [field.key]: e.target.value })}
                        >
                          <MenuItem value="">-- Unmapped --</MenuItem>
                          {headers.map((h) => (
                            <MenuItem key={h} value={h}>
                              {h}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Paper>
                  </Grid>
                ))}
              </Grid>

              <Box sx={{ display: "flex", justifyContent: "space-between", mt: 4 }}>
                <Button variant="outlined" onClick={() => setActiveStep(0)}>
                  Back to Upload
                </Button>
                <Button
                  variant="contained"
                  startIcon={<CheckIcon />}
                  onClick={() => mapColumnsMutation.mutate()}
                  disabled={mapColumnsMutation.isPending}
                >
                  {mapColumnsMutation.isPending ? "Validating Dry Run..." : "Save Mapping & Validate Preview"}
                </Button>
              </Box>
            </CardContent>
          </Card>
        )}

        {/* Step 3 & 4: Preview, Value Cleaning & Dry Run Review */}
        {(activeStep === 2 || activeStep === 3) && validationReport && (
          <Card variant="outlined">
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" fontWeight={700} gutterBottom>
                Step 3 & 4 — Transformation & Validation Preview
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Review before-and-after value cleaning, auto-transformations, warnings, and field-level validation errors.
              </Typography>

              {/* Validation Metrics Summary */}
              <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid item xs={6} sm={3}>
                  <Paper variant="outlined" sx={{ p: 2, textAlign: "center", bgcolor: "#f8fafc" }}>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>Total Non-Blank Rows</Typography>
                    <Typography variant="h4" fontWeight={800}>{validationReport.totalRows}</Typography>
                  </Paper>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Paper variant="outlined" sx={{ p: 2, textAlign: "center", bgcolor: "#f0fdf4", borderColor: "#bbf7d0" }}>
                    <Typography variant="caption" color="success.main" fontWeight={600}>Valid / Auto-Cleaned</Typography>
                    <Typography variant="h4" fontWeight={800} color="success.main">{validationReport.validCount}</Typography>
                  </Paper>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Paper variant="outlined" sx={{ p: 2, textAlign: "center", bgcolor: "#fffbeb", borderColor: "#fde68a" }}>
                    <Typography variant="caption" color="warning.main" fontWeight={600}>Soft Warnings</Typography>
                    <Typography variant="h4" fontWeight={800} color="warning.main">{validationReport.warningCount || 0}</Typography>
                  </Paper>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Paper variant="outlined" sx={{ p: 2, textAlign: "center", bgcolor: "#fef2f2", borderColor: "#fecaca" }}>
                    <Typography variant="caption" color="error.main" fontWeight={600}>Failed Rows (Errors)</Typography>
                    <Typography variant="h4" fontWeight={800} color="error.main">{validationReport.errorCount}</Typography>
                  </Paper>
                </Grid>
              </Grid>

              {/* Action Buttons for Error CSV Export */}
              {(validationReport.errorCount > 0 || (validationReport.warningCount || 0) > 0) && (
                <Alert
                  severity={validationReport.errorCount > 0 ? "warning" : "info"}
                  action={
                    <Button color="inherit" size="small" startIcon={<DownloadIcon />} onClick={handleDownloadReport}>
                      Download Validation Report
                    </Button>
                  }
                  sx={{ mb: 3 }}
                >
                  {validationReport.errorCount > 0
                    ? `${validationReport.errorCount} row(s) contain validation errors. Partial import will skip error rows and import valid rows.`
                    : `${validationReport.warningCount} row(s) contain soft warnings (e.g. phone notes cleaned, near-duplicates).`}
                </Alert>
              )}

              {/* Before / After Preview Table */}
              <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                Before / After Value Cleaning Preview
              </Typography>
              <TableContainer component={Paper} variant="outlined" sx={{ mb: 3, maxHeight: 400 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700, bgcolor: "#f8fafc" }}>Row #</TableCell>
                      <TableCell sx={{ fontWeight: 700, bgcolor: "#f8fafc" }}>Status</TableCell>
                      <TableCell sx={{ fontWeight: 700, bgcolor: "#f8fafc" }}>Raw Input Values</TableCell>
                      <TableCell sx={{ fontWeight: 700, bgcolor: "#f8fafc" }}>Cleaned / Transformed Values</TableCell>
                      <TableCell sx={{ fontWeight: 700, bgcolor: "#f8fafc" }}>Auto-Clean Notes & Errors</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(validationReport.rows || []).map((r: any) => (
                      <TableRow key={r.rowNumber} hover>
                        <TableCell sx={{ fontWeight: 600 }}>Line {r.rowNumber}</TableCell>
                        <TableCell>
                          <Chip
                            label={r.status}
                            size="small"
                            color={
                              r.status === "VALID"
                                ? "success"
                                : r.status === "CLEANED"
                                ? "info"
                                : r.status === "WARNING"
                                ? "warning"
                                : "error"
                            }
                            icon={
                              r.status === "CLEANED" ? (
                                <CleanIcon fontSize="small" />
                              ) : r.status === "WARNING" ? (
                                <WarningIcon fontSize="small" />
                              ) : r.status === "ERROR" ? (
                                <ErrorIcon fontSize="small" />
                              ) : (
                                <CheckIcon fontSize="small" />
                              )
                            }
                            sx={{ fontWeight: 700 }}
                          />
                        </TableCell>
                        <TableCell sx={{ fontSize: "0.8rem", color: "text.secondary", maxWidth: 220 }}>
                          {Object.entries(r.raw || {})
                            .map(([k, v]) => `${k}: "${v}"`)
                            .join(", ")}
                        </TableCell>
                        <TableCell sx={{ fontSize: "0.85rem", fontWeight: 600, maxWidth: 240 }}>
                          {Object.entries(r.cleaned || {})
                            .map(([k, v]) => `${k}: "${v}"`)
                            .join(", ")}
                        </TableCell>
                        <TableCell sx={{ fontSize: "0.8rem" }}>
                          {r.changes?.map((c: string, idx: number) => (
                            <Typography key={idx} variant="caption" display="block" color="primary.main">
                              ✨ {c}
                            </Typography>
                          ))}
                          {r.warnings?.map((w: any, idx: number) => (
                            <Typography key={idx} variant="caption" display="block" color="warning.main" fontWeight={600}>
                              ⚠️ {w.message}
                            </Typography>
                          ))}
                          {r.errors?.map((e: any, idx: number) => (
                            <Typography key={idx} variant="caption" display="block" color="error.main" fontWeight={700}>
                              ❌ {e.message}
                            </Typography>
                          ))}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Button variant="outlined" onClick={() => setActiveStep(1)}>
                  Back to Column Mapping
                </Button>
                <Button
                  variant="contained"
                  color="primary"
                  startIcon={<CheckIcon />}
                  onClick={() => setActiveStep(4)}
                  disabled={validationReport.validCount === 0}
                >
                  Proceed to Confirm Import ({validationReport.validCount} Valid Rows)
                </Button>
              </Box>
            </CardContent>
          </Card>
        )}

        {/* Step 5: Execution */}
        {activeStep === 4 && (
          <Card variant="outlined">
            <CardContent sx={{ p: 4, textAlign: "center" }}>
              <Typography variant="h5" fontWeight={800} gutterBottom>
                Step 5 — Ready to Execute Bulk Import
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 4, maxWidth: 600, mx: "auto" }}>
                You are about to commit <strong>{validationReport?.validCount || 0} valid rows</strong> into the{" "}
                <strong>{module.toUpperCase()}</strong> database. Any invalid rows with errors will be skipped automatically.
              </Typography>

              {executeImportMutation.isPending && (
                <Box sx={{ width: "80%", mx: "auto", my: 4 }}>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Importing records in database transaction...
                  </Typography>
                  <LinearProgress />
                </Box>
              )}

              <Box sx={{ display: "flex", justifyContent: "center", gap: 2 }}>
                <Button variant="outlined" onClick={() => setActiveStep(2)} disabled={executeImportMutation.isPending}>
                  Back to Preview
                </Button>
                <Button
                  variant="contained"
                  color="success"
                  size="large"
                  startIcon={<CheckIcon />}
                  onClick={() => executeImportMutation.mutate()}
                  disabled={executeImportMutation.isPending}
                  sx={{ px: 4, py: 1.5, fontWeight: 700 }}
                >
                  {executeImportMutation.isPending ? "Executing Import..." : "Confirm & Execute Import Now"}
                </Button>
              </Box>
            </CardContent>
          </Card>
        )}

        {/* Step 6: Summary */}
        {activeStep === 5 && (
          <Card variant="outlined">
            <CardContent sx={{ p: 4, textAlign: "center" }}>
              <CheckIcon color="success" sx={{ fontSize: 64, mb: 1 }} />
              <Typography variant="h4" fontWeight={800} gutterBottom>
                Bulk Import Completed!
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                Data records have been successfully written to the system database.
              </Typography>

              <Paper variant="outlined" sx={{ p: 3, maxWidth: 500, mx: "auto", mb: 4, bgcolor: "#fafafa" }}>
                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <Typography variant="body2" color="text.secondary">Import Module</Typography>
                    <Typography variant="h6" fontWeight={700}>{module.toUpperCase()}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="body2" color="text.secondary">Imported Rows</Typography>
                    <Typography variant="h6" fontWeight={700} color="success.main">
                      {executionSummary?.successRows ?? validationReport?.validCount ?? 0} / {executionSummary?.totalRows ?? validationReport?.totalRows ?? 0}
                    </Typography>
                  </Grid>
                </Grid>
              </Paper>

              <Box sx={{ display: "flex", justifyContent: "center", gap: 2 }}>
                {(validationReport?.errorCount || 0) > 0 && (
                  <Button variant="outlined" startIcon={<DownloadIcon />} onClick={handleDownloadReport}>
                    Download Failed Rows Report (CSV)
                  </Button>
                )}
                <Button
                  variant="contained"
                  onClick={() => {
                    setActiveStep(0);
                    setActiveJobId(null);
                    setValidationReport(null);
                    setExecutionSummary(null);
                  }}
                >
                  Start New Import
                </Button>
              </Box>
            </CardContent>
          </Card>
        )}

        {/* Import History Table */}
        <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
            <HistoryIcon color="primary" />
            <Typography variant="h6" fontWeight={600}>
              Past Import Job Audit Log
            </Typography>
          </Box>
          <Divider sx={{ mb: 2 }} />
          <DataTable
            columns={jobHistoryColumns}
            data={jobs}
            loading={loadingJobs}
            emptyTitle="No Past Import Jobs"
            emptyMessage="No data imports have been run yet."
          />
        </Paper>

        {/* Job Error Details Dialog */}
        <Dialog open={Boolean(selectedJobErrors)} onClose={() => setSelectedJobErrors(null)} maxWidth="sm" fullWidth>
          <DialogTitle sx={{ fontWeight: 700 }}>Failed Import Rows</DialogTitle>
          <DialogContent dividers>
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead sx={{ bgcolor: "#f8fafc" }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700, width: 90 }}>Row</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Reason</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(selectedJobErrors?.rows || []).map((r, idx) => (
                    <TableRow key={idx}>
                      <TableCell>{r.row ?? "-"}</TableCell>
                      <TableCell>{r.message || r.error || "Unknown error"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </DialogContent>
          <DialogActions>
            {selectedJobErrors && (
              <Button
                variant="outlined"
                startIcon={<DownloadIcon />}
                onClick={() => handleDownloadJobErrors(selectedJobErrors.jobId, selectedJobErrors.rows)}
              >
                Download CSV
              </Button>
            )}
            <Button variant="contained" onClick={() => setSelectedJobErrors(null)}>
              Close
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </DashboardLayout>
  );
}
