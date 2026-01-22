import { Request, Response, NextFunction } from "express";
import { ZodSchema, ZodError } from "zod";

/**
 * Middleware to validate request body, query, or params using Zod schemas
 * @param schema - Zod schema to validate against
 * @param source - Where to validate from: 'body', 'query', or 'params' (default: 'body')
 */
export const validateZodRequest = (
  schema: ZodSchema,
  source: "body" | "query" | "params" = "body"
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const dataToValidate =
        source === "body"
          ? req.body
          : source === "query"
            ? req.query
            : req.params;

      const result = schema.safeParse(dataToValidate);

      if (!result.success) {
        const errors = result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        }));

        return res.status(400).json({
          error: "Validation Error",
          message: "Invalid request data",
          errors,
        });
      }

      // Replace the original data with validated and parsed data
      if (source === "body") {
        req.body = result.data;
      } else if (source === "query") {
        req.query = result.data as any;
      } else {
        req.params = result.data as any;
      }

      next();
    } catch (error) {
      // Fallback error handling
      if (error instanceof ZodError) {
        const errors = error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        }));

        return res.status(400).json({
          error: "Validation Error",
          message: "Invalid request data",
          errors,
        });
      }

      return res.status(500).json({
        error: "Internal Server Error",
        message: "An error occurred during validation",
      });
    }
  };
};
