import React, { forwardRef } from "react";
import { TextField, TextFieldProps } from "@mui/material";
import { FieldError } from "react-hook-form";

export type FormFieldProps = TextFieldProps & {
  errorObj?: FieldError;
};

export const FormField = forwardRef<HTMLInputElement, FormFieldProps>(
  ({ errorObj, helperText, ...props }, ref) => {
    return (
      <TextField
        fullWidth
        variant="outlined"
        size="small"
        inputRef={ref}
        error={Boolean(errorObj)}
        helperText={errorObj?.message || helperText}
        sx={{ mb: 2 }}
        {...props}
      />
    );
  }
);

FormField.displayName = "FormField";
