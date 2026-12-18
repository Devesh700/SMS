"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import { Snackbar, Alert, AlertColor, Slide, SlideProps } from "@mui/material";
import { mapErrorMessage } from "@/lib/error-mapper";

interface ToastOptions {
  message: string;
  severity?: AlertColor;
  duration?: number;
}

interface ToastContextType {
  showToast: (message: string, severity?: AlertColor, duration?: number) => void;
  showSuccess: (message: string) => void;
  showSuccessToast: (message: string) => void;
  showError: (error: any, fallbackMessage?: string) => void;
  showErrorToast: (error: any, fallbackMessage?: string) => void;
  showInfo: (message: string) => void;
  showWarning: (message: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

function SlideTransition(props: SlideProps) {
  return <Slide {...props} direction="up" />;
}

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [severity, setSeverity] = useState<AlertColor>("info");
  const [duration, setDuration] = useState(4000);

  const showToast = useCallback((msg: string, sev: AlertColor = "info", dur: number = 4000) => {
    setMessage(msg);
    setSeverity(sev);
    setDuration(dur);
    setOpen(true);
  }, []);

  const showSuccess = useCallback(
    (msg: string) => {
      showToast(msg, "success", 4000);
    },
    [showToast]
  );

  const showError = useCallback(
    (error: any, fallbackMessage?: string) => {
      const formattedMsg = mapErrorMessage(error, fallbackMessage);
      showToast(formattedMsg, "error", 5000);
    },
    [showToast]
  );

  const showInfo = useCallback(
    (msg: string) => {
      showToast(msg, "info", 4000);
    },
    [showToast]
  );

  const showWarning = useCallback(
    (msg: string) => {
      showToast(msg, "warning", 5000);
    },
    [showToast]
  );

  const handleClose = (_?: React.SyntheticEvent | Event, reason?: string) => {
    if (reason === "clickaway") return;
    setOpen(false);
  };

  return (
    <ToastContext.Provider
      value={{
        showToast,
        showSuccess,
        showSuccessToast: showSuccess,
        showError,
        showErrorToast: showError,
        showInfo,
        showWarning,
      }}
    >
      {children}
      <Snackbar
        open={open}
        autoHideDuration={duration}
        onClose={handleClose}
        TransitionComponent={SlideTransition}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        sx={{ zIndex: (theme) => theme.zIndex.tooltip + 100 }}
      >
        <Alert
          onClose={handleClose}
          severity={severity}
          variant="filled"
          elevation={6}
          sx={{
            width: "100%",
            borderRadius: 2,
            fontWeight: 600,
            fontSize: "0.875rem",
            boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -4px rgba(0,0,0,0.1)",
          }}
        >
          {message}
        </Alert>
      </Snackbar>
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextType {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}

