// src/middleware/errorHandler.ts
import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Handle Zod validation errors
  if (err instanceof ZodError) {
    const errors = err.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));

    return res.status(400).json({
      error: "Validation Error",
      message: "Invalid request data",
      errors,
    });
  }

  // Handle Joi validation errors (if any escape the validateRequest middleware)
  if (err.isJoi) {
    return res.status(400).json({
      error: "Validation Error",
      message: err.details[0]?.message || "Invalid request data",
    });
  }

  // Log error for debugging
  console.error("Error:", err);
  if (err.stack) {
    console.error("Stack:", err.stack);
  }

  // Default error response
  const statusCode = err.status || err.statusCode || 500;
  res.status(statusCode).json({
    error: err.message || "Internal Server Error",
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
};
