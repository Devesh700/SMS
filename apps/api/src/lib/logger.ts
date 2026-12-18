import pino from "pino";

export const logger = pino({
  level: process.env.LOG_LEVEL || "info",
  transport:
    process.env.NODE_ENV !== "production"
      ? {
          target: "pino-pretty", // Check for the trailing "y" here
          options: {
            colorize: true,
          },
        }
      : undefined,
});
