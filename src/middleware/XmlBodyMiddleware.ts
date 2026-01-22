import { Request, Response, NextFunction } from "express";
import express from "express";

/**
 * Middleware to capture and log ALL incoming data for webhook processing
 * Captures raw body regardless of content type
 */
const textParser = express.text({
  type: "*/*", // Accept any content type
  limit: "10mb",
});

export const xmlBodyMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.log("=".repeat(80));
  console.log("🔧 [XML_BODY_MIDDLEWARE] Middleware started");
  console.log("=".repeat(80));

  // Log ALL request information
  console.log("📋 [XML_BODY_MIDDLEWARE] Complete Request Info:", {
    method: req.method,
    url: req.url,
    path: req.path,
    originalUrl: req.originalUrl,
    baseUrl: req.baseUrl,
    protocol: req.protocol,
    secure: req.secure,
    hostname: req.hostname,
    ip: req.ip,
    ips: req.ips,
  });

  console.log(
    "📋 [XML_BODY_MIDDLEWARE] ALL Headers:",
    JSON.stringify(req.headers, null, 2)
  );

  console.log("📋 [XML_BODY_MIDDLEWARE] Query Params:", {
    query: req.query,
    query_string: req.url.split("?")[1] || "none",
    query_keys: Object.keys(req.query),
    query_values: Object.entries(req.query).reduce(
      (acc, [key, value]) => {
        const strValue = String(value);
        acc[key] = {
          value:
            strValue.length > 500
              ? strValue.substring(0, 500) + "..."
              : strValue,
          full_length: strValue.length,
          type: typeof value,
        };
        return acc;
      },
      {} as Record<string, any>
    ),
  });

  console.log("📋 [XML_BODY_MIDDLEWARE] Route Params:", req.params);

  // Log if body already exists before parsing
  if (req.body) {
    console.log(
      "⚠️ [XML_BODY_MIDDLEWARE] Body already exists BEFORE parsing:",
      {
        type: typeof req.body,
        is_string: typeof req.body === "string",
        is_object: typeof req.body === "object",
        is_array: Array.isArray(req.body),
        length: typeof req.body === "string" ? req.body.length : "N/A",
        keys:
          typeof req.body === "object" && !Array.isArray(req.body)
            ? Object.keys(req.body)
            : "N/A",
        full_content:
          typeof req.body === "string"
            ? req.body
            : JSON.stringify(req.body, null, 2),
      }
    );
  }

  // Use the text parser to capture raw body
  textParser(req, res, (err: any) => {
    if (err) {
      console.error("❌ [XML_BODY_MIDDLEWARE] Error parsing body:", {
        error: err.message,
        stack: err.stack,
        error_type: err.constructor?.name,
      });
      // Don't fail, continue anyway to see what we have
    }

    // Log what we received AFTER parsing
    console.log("✅ [XML_BODY_MIDDLEWARE] Body AFTER parsing:", {
      has_body: !!req.body,
      type: typeof req.body,
      is_string: typeof req.body === "string",
      is_object: typeof req.body === "object",
      is_array: Array.isArray(req.body),
      is_null: req.body === null,
      is_undefined: req.body === undefined,
      length: typeof req.body === "string" ? req.body.length : "N/A",
      keys:
        typeof req.body === "object" &&
        !Array.isArray(req.body) &&
        req.body !== null
          ? Object.keys(req.body)
          : "N/A",
    });

    // Show full content (truncated if too long)
    if (req.body) {
      const bodyStr =
        typeof req.body === "string"
          ? req.body
          : JSON.stringify(req.body, null, 2);

      console.log("📄 [XML_BODY_MIDDLEWARE] Full Body Content:", {
        full_length: bodyStr.length,
        first_2000_chars: bodyStr.substring(0, 2000),
        last_500_chars:
          bodyStr.length > 500
            ? bodyStr.substring(bodyStr.length - 500)
            : bodyStr,
        starts_with: bodyStr.substring(0, 100),
        ends_with:
          bodyStr.length > 100
            ? bodyStr.substring(bodyStr.length - 100)
            : bodyStr,
        is_xml: bodyStr.trim().startsWith("<"),
        is_json:
          bodyStr.trim().startsWith("{") || bodyStr.trim().startsWith("["),
        is_empty: bodyStr.trim().length === 0,
        line_count: bodyStr.split("\n").length,
      });

      // Try to identify the format
      const trimmed = bodyStr.trim();
      let detectedFormat = "unknown";
      if (trimmed.startsWith("<")) {
        detectedFormat = "XML";
      } else if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
        detectedFormat = "JSON";
      } else if (trimmed.includes("=") && trimmed.includes("&")) {
        detectedFormat = "URL-encoded";
      } else if (trimmed.length > 0) {
        detectedFormat = "plain text";
      } else {
        detectedFormat = "empty";
      }

      console.log("🔍 [XML_BODY_MIDDLEWARE] Detected Format:", detectedFormat);
    } else {
      console.log("⚠️ [XML_BODY_MIDDLEWARE] No body received at all");
    }

    console.log("=".repeat(80));
    next();
  });
};
