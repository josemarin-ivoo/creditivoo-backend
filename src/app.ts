import "./lib/instrument";
import * as Sentry from "@sentry/node";
// Ensure environment variables are validated early
import "./config/environment";

import express from "express";
import { logger } from "./middleware/logger";
import routes from "./routes";
import { setupSwagger } from "../swagger";
import cors from "cors";
import { notFoundHandler } from "./middleware/NotFound";
import { errorHandler } from "./middleware/ErrorHandler";
import { setupCronJobs } from "./jobs/cron-jobs";
import { TimeZoneMiddleware } from "./middleware/TimeZoneMiddleware";

import { corsOptions } from "./config/cors";
import { requestIdMiddleware } from "./middleware/RequestId";
// import { initSentry } from "./config/sentry";
import { applySecurity } from "./config/security";
import { PurchaseController } from "./modules/purchase/purchase.controller";

const app = express();

// === 🔹 Trust Proxy (required for rate limiting behind reverse proxy) ===
// Enable trust proxy to properly handle X-Forwarded-For headers from proxies/load balancers
app.set("trust proxy", true);

// === 🔹 Init Sentry ===
// initSentry();

// === 🔹 Security Layer (Helmet, HPP, Rate Limit) ===
applySecurity(app);

// === 🔹 CORS ===
app.use(cors(corsOptions));
app.options("*", cors());

// === 🔹 JSON Body Parsing ===
// Note: Raw body capture for webhook is handled in the specific route
// to avoid consuming the stream before it can be captured
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));

// === 🔹 Custom Middlewares ===
app.use(requestIdMiddleware);
app.use(logger);
app.use(TimeZoneMiddleware);

// === 🔹 Health Check (DevOps / K8S / LB) ===
app.get("/health", (_, res) => {
  res.json({ status: "ok", uptime: process.uptime() });
});

// === 🔹 Payment Validator Webhook (outside /api) ===
// Route: GET /purchases/paymentValidator/transaction/confirm/p/@control@
// This endpoint must be outside /api as required by the payment validator service
// Note: No XML is received, so we query MegaSoft directly using the control number
app.get(
  "/purchases/paymentValidator/transaction/confirm/p/:control",
  PurchaseController.paymentValidatorWebhook
);

// === 🔹 Main API Routes ===
app.use("/api", routes);

// === 🔹 Swagger Docs ===
setupSwagger(app);

// === 🔹 Cron Jobs (Optional per ENV) ===
setupCronJobs();

// Sentry.setupExpressErrorHandler(app);
// === 🔹 Custom Error Handling ===
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
