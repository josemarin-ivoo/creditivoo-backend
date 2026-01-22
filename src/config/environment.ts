import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "staging", "production"])
    .default("development"),
  PORT: z.string().default("3000"),
  DATABASE_URL: z.string(),
  JWT_SECRET: z.string(),
  SENTRY_DSN: z.string().optional(),
  PUBLIC_API_KEY: z.string().optional(), // Public API key for public endpoints
  DIDIT_API_KEY: z.string().optional(), // Didit API key for KYC verification
  DIDIT_WEBHOOK_SECRET_KEY: z.string().optional(), // Didit webhook secret for signature verification
  DIDIT_WEBHOOK_URL: z.string().optional(), // Webhook URL for Didit callbacks
  DIDIT_WORKFLOW_ID: z.string().optional(), // Didit workflow ID
  DIDIT_BASE_URL: z.string().optional(), // Didit API base URL (defaults to https://verification.didit.me/v2)
});

// Use safeParse to handle errors gracefully
const envResult = envSchema.safeParse(process.env);

if (!envResult.success) {
  console.error("❌ Environment validation failed:");
  // ZodError has .issues, not .errors
  envResult.error.issues.forEach((issue) => {
    console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
  });
  process.exit(1);
}

export const env = envResult.data;
