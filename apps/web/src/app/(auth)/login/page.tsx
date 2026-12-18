"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Box, Card, CardContent, Typography, Button, Alert, Container, CircularProgress } from "@mui/material";
import { School as SchoolIcon } from "@mui/icons-material";
import { FormField } from "@/components/ui/FormField";
import { apiClient } from "@/lib/api-client";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

const loginSchema = z.object({
  schoolCode: z.string().min(1, "School Code is required"),
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      schoolCode: "",
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setErrorMessage(null);
    const response = await apiClient("/auth/login", {
      method: "POST",
      body: JSON.stringify(values),
    });

    if (response.success) {
      queryClient.clear();
      router.push("/");
    } else {
      setErrorMessage(response.error?.message || "Login failed. Please check your credentials.");
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)",
        py: 4,
      }}
    >
      <Container maxWidth="xs">
        <Card sx={{ p: 2, borderRadius: 3, boxShadow: "0 20px 25px -5px rgb(0 0 0 / 0.3)" }}>
          <CardContent>
            <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", mb: 3 }}>
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: 2,
                  bgcolor: "primary.main",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "white",
                  mb: 1.5,
                }}
              >
                <SchoolIcon fontSize="large" />
              </Box>
              <Typography variant="h5" sx={{ fontWeight: 700, color: "#0f172a" }}>
                SchoolERP Sign In
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Enter your school code and credentials
              </Typography>
            </Box>

            {errorMessage && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {errorMessage}
              </Alert>
            )}

            <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
              <FormField
                label="School Code"
                placeholder="e.g. SCH001"
                {...register("schoolCode")}
                errorObj={errors.schoolCode}
              />
              <FormField
                label="Email Address"
                placeholder="admin@school.com"
                type="email"
                {...register("email")}
                errorObj={errors.email}
              />
              <FormField
                label="Password"
                placeholder="••••••••"
                type="password"
                {...register("password")}
                errorObj={errors.password}
              />
              <Button
                type="submit"
                fullWidth
                variant="contained"
                size="large"
                disabled={isSubmitting}
                sx={{ mt: 1, py: 1.2 }}
              >
                {isSubmitting ? <CircularProgress size={24} color="inherit" /> : "Sign In"}
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}
