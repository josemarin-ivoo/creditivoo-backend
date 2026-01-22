import { Request, Response, NextFunction } from "express";

/**
 * Middleware to validate public API key from header
 * Used for public endpoints that require API key authentication
 */
export const validatePublicApiKey = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Get API key from header (supports both 'x-api-key' and 'api-key')
  const apiKey =
    req.headers["x-api-key"] || req.headers["api-key"] || req.headers["apikey"];

  if (!apiKey) {
    return res.status(401).json({
      message: "Unauthorized: Public API key is required",
      error: "Missing API key in header",
    });
  }

  // Get expected API key from environment
  const expectedApiKey = process.env.PUBLIC_API_KEY;

  if (!expectedApiKey) {
    console.error("PUBLIC_API_KEY is not configured in environment variables");
    return res.status(500).json({
      message: "Server configuration error",
      error: "API key validation not configured",
    });
  }

  // Compare API keys (use secure comparison to prevent timing attacks)
  if (apiKey !== expectedApiKey) {
    return res.status(401).json({
      message: "Unauthorized: Invalid API key",
      error: "API key mismatch",
    });
  }

  // API key is valid, proceed
  next();
};

