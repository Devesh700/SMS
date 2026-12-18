"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Box,
  Typography,
  Chip,
  CircularProgress,
  Divider,
  Paper,
  Autocomplete,
} from "@mui/material";
import {
  Payments as PaymentsIcon,
  ReceiptLong as ReceiptIcon,
  CheckCircle as SuccessIcon,
  Close as CloseIcon,
} from "@mui/icons-material";
import { useToast } from "@/components/ui/ToastProvider";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { StudentDTO, FeeMode, FeeStatus } from "@school-erp/shared-types";

interface QuickFeeModalProps {
  open: boolean;
  onClose: () => void;
  initialStudent?: StudentDTO | null;
  onSuccess?: () => void;
}

export const QuickFeeModal: React.FC<QuickFeeModalProps> = ({
  open,
  onClose,
  initialStudent,
  onSuccess,
}) => {
  const { showSuccess, showError } = useToast();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<StudentDTO | null>(initialStudent || null);
  const [amount, setAmount] = useState<string>("");
  const [feeHead, setFeeHead] = useState<string>("Tuition Fee");
  const [mode, setMode] = useState<FeeMode>(FeeMode.CASH);
  const [receiptResult, setReceiptResult] = useState<any | null>(null);

  useEffect(() => {
    if (initialStudent) {
      setSelectedStudent(initialStudent);
    }
  }, [initialStudent]);

  // Search students for auto-complete if none preselected
  const { data: searchRes, isLoading: searchingStudents } = useQuery({
    queryKey: ["quick-fee-student-search", searchQuery],
    queryFn: () => apiClient<StudentDTO[]>(`/students?search=${encodeURIComponent(searchQuery)}&limit=10`),
    enabled: open && searchQuery.length >= 2 && !selectedStudent,
  });

  const studentOptions = searchRes?.data || [];

  // Fetch dues for selected student
  const { data: duesRes, isLoading: loadingDues } = useQuery({
    queryKey: ["quick-fee-dues", selectedStudent?.id],
    queryFn: () => apiClient<any>(`/fees/dues/${selectedStudent?.id}`),
    enabled: open && !!selectedStudent?.id,
  });

  const duesData = duesRes?.data;
  const balanceDue = duesData?.balanceDue !== undefined ? Number(duesData.balanceDue) : 0;

  // Auto-fill amount with balance due if user clicks "Pay Full Balance"
  const handlePayFullBalance = () => {
    if (balanceDue > 0) {
      setAmount(balanceDue.toString());
    }
  };

  const collectMutation = useMutation({
    mutationFn: () =>
      apiClient("/fees/collect", {
        method: "POST",
        body: JSON.stringify({
          studentId: selectedStudent!.id,
          amount: Number(amount),
          mode,
          feeHead: feeHead || "Tuition Fee",
        }),
      }),
    onSuccess: (res: any) => {
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: ["students"] });
        queryClient.invalidateQueries({ queryKey: ["fee-structures"] });
        queryClient.invalidateQueries({ queryKey: ["quick-fee-dues"] });
        queryClient.invalidateQueries({ queryKey: ["student-history"] });
        setReceiptResult(res.data);
        showSuccess(`Fee payment of ₹${Number(amount).toLocaleString()} collected successfully!`);
        if (onSuccess) onSuccess();
      } else {
        showError(res.error, "Payment collection failed");
      }
    },
    onError: (err) => showError(err, "Payment collection failed"),
  });

  const handleResetAndClose = () => {
    setSelectedStudent(initialStudent || null);
    setSearchQuery("");
    setAmount("");
    setReceiptResult(null);
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleResetAndClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ pb: 1, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Box
            sx={{
              p: 1,
              borderRadius: 2,
              bgcolor: "primary.light",
              color: "primary.contrastText",
              display: "flex",
            }}
          >
            <PaymentsIcon fontSize="small" />
          </Box>
          <Box>
            <Typography variant="h6" fontWeight={700}>
              Quick Fee Payment
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Record fee collection & auto-generate receipt in 1 step
            </Typography>
          </Box>
        </Box>
      </DialogTitle>

      <Divider />

      <DialogContent sx={{ py: 2.5 }}>
        {receiptResult ? (
          // Success & Receipt Screen
          <Box sx={{ textAlign: "center", py: 2 }}>
            <SuccessIcon color="success" sx={{ fontSize: 56, mb: 1.5 }} />
            <Typography variant="h5" fontWeight={800} gutterBottom>
              Payment Successful!
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
              Receipt No: <strong>{receiptResult.receiptNo || receiptResult.receipt?.invoiceNumber}</strong>
            </Typography>

            <Paper variant="outlined" sx={{ p: 2, mb: 3, bgcolor: "#f8fafc", textAlign: "left" }}>
              <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  Student Name:
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {selectedStudent?.firstName} {selectedStudent?.lastName}
                </Typography>
              </Box>
              <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  Admission No:
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {selectedStudent?.admissionNo}
                </Typography>
              </Box>
              <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  Amount Paid:
                </Typography>
                <Typography variant="body2" fontWeight={700} color="success.main">
                  ₹{Number(amount).toLocaleString()}
                </Typography>
              </Box>
              <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  Payment Mode:
                </Typography>
                <Chip label={mode} size="small" variant="outlined" />
              </Box>
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography variant="body2" color="text.secondary">
                  Updated Balance Due:
                </Typography>
                <Typography variant="body2" fontWeight={700} color={receiptResult.balanceDue > 0 ? "warning.main" : "text.secondary"}>
                  ₹{Number(receiptResult.balanceDue || 0).toLocaleString()}
                </Typography>
              </Box>
            </Paper>

            <Box sx={{ display: "flex", gap: 1.5, justifyContent: "center" }}>
              <Button
                variant="outlined"
                startIcon={<ReceiptIcon />}
                onClick={() => window.print()}
              >
                Print Receipt
              </Button>
              <Button
                variant="contained"
                onClick={handleResetAndClose}
              >
                Done
              </Button>
            </Box>
          </Box>
        ) : (
          // Payment Form
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
            {/* Student Selector / Info */}
            {!initialStudent ? (
              <Autocomplete
                options={studentOptions}
                getOptionLabel={(opt) => `${opt.firstName} ${opt.lastName} (${opt.admissionNo})`}
                value={selectedStudent}
                onChange={(_, val) => setSelectedStudent(val)}
                onInputChange={(_, val) => setSearchQuery(val)}
                loading={searchingStudents}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Search Student by Name or Admission No"
                    placeholder="Type at least 2 letters..."
                    autoFocus
                    InputProps={{
                      ...params.InputProps,
                      endAdornment: (
                        <>
                          {searchingStudents ? <CircularProgress color="inherit" size={20} /> : null}
                          {params.InputProps.endAdornment}
                        </>
                      ),
                    }}
                  />
                )}
              />
            ) : (
              <Paper variant="outlined" sx={{ p: 1.5, bgcolor: "#f8fafc", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Box>
                  <Typography variant="subtitle2" fontWeight={700}>
                    {selectedStudent?.firstName} {selectedStudent?.lastName}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Admission No: {selectedStudent?.admissionNo}
                  </Typography>
                </Box>
                <Chip label={selectedStudent?.status || "ACTIVE"} color="primary" size="small" variant="outlined" />
              </Paper>
            )}

            {/* Dues Summary Banner */}
            {selectedStudent && (
              <Box>
                {loadingDues ? (
                  <Box sx={{ display: "flex", justifyContent: "center", py: 1 }}>
                    <CircularProgress size={24} />
                  </Box>
                ) : (
                  <Paper
                    variant="outlined"
                    sx={{
                      p: 1.5,
                      bgcolor: balanceDue > 0 ? "#fffbeb" : "#f0fdf4",
                      borderColor: balanceDue > 0 ? "#fef3c7" : "#dcfce7",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight={500}>
                        Current Remaining Balance
                      </Typography>
                      <Typography variant="h6" fontWeight={800} color={balanceDue > 0 ? "#b45309" : "#15803d"}>
                        ₹{balanceDue.toLocaleString()}
                      </Typography>
                    </Box>
                    {balanceDue > 0 && (
                      <Button
                        size="small"
                        variant="outlined"
                        color="warning"
                        onClick={handlePayFullBalance}
                        sx={{ fontSize: "0.75rem", fontWeight: 700 }}
                      >
                        Fill Full Dues (₹{balanceDue})
                      </Button>
                    )}
                  </Paper>
                )}
              </Box>
            )}

            {/* Amount & Mode Inputs */}
            <Box sx={{ display: "flex", gap: 2 }}>
              <TextField
                fullWidth
                label="Amount to Collect (₹)"
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                required
                InputProps={{
                  startAdornment: <Typography sx={{ mr: 0.5, color: "text.secondary" }}>₹</Typography>,
                }}
              />
              <FormControl fullWidth>
                <InputLabel>Payment Mode</InputLabel>
                <Select
                  value={mode}
                  label="Payment Mode"
                  onChange={(e) => setMode(e.target.value as FeeMode)}
                >
                  <MenuItem value={FeeMode.CASH}>Cash</MenuItem>
                  <MenuItem value={FeeMode.ONLINE}>Online / UPI / NetBanking</MenuItem>
                  <MenuItem value={FeeMode.CHEQUE}>Cheque / DD</MenuItem>
                </Select>
              </FormControl>
            </Box>

            {/* Fee Head */}
            <TextField
              fullWidth
              label="Fee Category / Head"
              value={feeHead}
              onChange={(e) => setFeeHead(e.target.value)}
              placeholder="e.g. Tuition Fee, Development, Exam Fee"
              helperText="Specifies the allocation category for accounting"
            />
          </Box>
        )}
      </DialogContent>

      {!receiptResult && (
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={handleResetAndClose} color="inherit">
            Cancel
          </Button>
          <Button
            variant="contained"
            color="primary"
            onClick={() => collectMutation.mutate()}
            disabled={!selectedStudent || !amount || Number(amount) <= 0 || collectMutation.isPending}
            startIcon={collectMutation.isPending ? <CircularProgress size={18} color="inherit" /> : <PaymentsIcon />}
          >
            {collectMutation.isPending ? "Recording..." : `Collect ₹${Number(amount || 0).toLocaleString()}`}
          </Button>
        </DialogActions>
      )}
    </Dialog>
  );
};
