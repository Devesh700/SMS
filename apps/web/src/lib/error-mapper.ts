/**
 * Error Mapper Utility — Translates technical API/database error codes
 * into clear, user-friendly natural language messages.
 */

export interface AppApiError {
  code?: string;
  message?: string;
  details?: any;
}

export function mapErrorMessage(error?: AppApiError | string | null, fallbackMessage: string = "An unexpected error occurred. Please try again."): string {
  if (!error) return fallbackMessage;

  const rawMessage = typeof error === "string" ? error : error.message || "";
  const code = typeof error === "object" ? error.code || "" : "";

  const lowerRaw = rawMessage.toLowerCase();
  const lowerCode = code.toLowerCase();

  // Database Constraint Violations
  if (lowerRaw.includes("unique constraint") || lowerRaw.includes("already exists") || lowerCode.includes("conflict")) {
    if (lowerRaw.includes("admissionno") || lowerRaw.includes("admission_no")) {
      return "A student with this admission number is already enrolled.";
    }
    if (lowerRaw.includes("email")) {
      return "An account with this email address already exists.";
    }
    if (lowerRaw.includes("code")) {
      return "This code is already registered in the system.";
    }
    return "This record already exists in the system.";
  }

  if (lowerRaw.includes("foreign key") || lowerRaw.includes("constraint violation")) {
    return "Cannot perform action because this item is referenced by other active records.";
  }

  // Authentication & Authorization Errors
  if (lowerCode === "unauthorized" || lowerRaw.includes("token") || lowerRaw.includes("unauthenticated")) {
    return "Your session has expired. Please sign in again.";
  }

  if (lowerCode === "forbidden" || lowerRaw.includes("permission") || lowerRaw.includes("lacks permission")) {
    return "You do not have administrative permission to perform this action.";
  }

  if (lowerRaw.includes("invalid credentials") || lowerRaw.includes("password")) {
    return "Incorrect email address or password. Please verify your login credentials.";
  }

  // Network & Server Errors
  if (lowerCode === "network_error" || lowerRaw.includes("failed to fetch") || lowerRaw.includes("network")) {
    return "Unable to connect to SchoolERP servers. Please check your internet connection.";
  }

  if (lowerCode === "internal_server_error" || lowerRaw.includes("500")) {
    return "The server encountered a temporary problem. Our team has been notified.";
  }

  // Validation Errors
  if (lowerRaw.includes("validation") || lowerRaw.includes("required")) {
    return rawMessage || "Please fill in all required fields correctly.";
  }

  return rawMessage || fallbackMessage;
}
