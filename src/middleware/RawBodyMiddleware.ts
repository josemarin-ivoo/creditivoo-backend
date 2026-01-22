import { Request, Response, NextFunction } from "express";

/**
 * Middleware to capture raw body for webhook signature verification
 * This MUST be used BEFORE express.json() middleware for the specific route
 * 
 * According to Didit docs: https://docs.didit.me/reference/webhooks
 * We must use the exact raw JSON string for signature verification
 * Any re-stringification can alter the payload and invalidate the signature
 */
export const rawBodyMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.log("=".repeat(80));
  console.log("🔧 [RAW_BODY] Middleware started - capturing raw body for webhook");
  console.log("=".repeat(80));
  
  console.log("📋 [RAW_BODY] Request info:", {
    method: req.method,
    url: req.url,
    path: req.path,
    content_type: req.headers["content-type"],
    content_length: req.headers["content-length"],
  });

  const chunks: Buffer[] = [];
  let hasData = false;
  let hasEnded = false;

  req.on("data", (chunk: Buffer) => {
    hasData = true;
    chunks.push(chunk);
    console.log("📥 [RAW_BODY] Received chunk:", {
      chunk_size: chunk.length,
      total_chunks: chunks.length,
      total_size: chunks.reduce((sum, c) => sum + c.length, 0),
    });
  });

  req.on("end", () => {
    hasEnded = true;
    const rawBody = Buffer.concat(chunks).toString("utf8");
    (req as any).rawBody = rawBody;
    
    console.log("✅ [RAW_BODY] Raw body captured successfully:", {
      length: rawBody.length,
      first_200_chars: rawBody.substring(0, 200),
      last_200_chars: rawBody.substring(Math.max(0, rawBody.length - 200)),
      is_json: rawBody.trim().startsWith("{") || rawBody.trim().startsWith("["),
    });
    
    // Verify it's valid JSON
    try {
      const parsed = JSON.parse(rawBody);
      console.log("✅ [RAW_BODY] Raw body is valid JSON");
      console.log("📦 [RAW_BODY] Parsed structure:", {
        has_session_id: !!parsed.session_id,
        has_status: !!parsed.status,
        has_webhook_type: !!parsed.webhook_type,
        has_decision: !!parsed.decision,
      });
    } catch (error: any) {
      console.error("❌ [RAW_BODY] Raw body is NOT valid JSON:", error.message);
    }
    
    console.log("=".repeat(80));
    next();
  });

  req.on("error", (error) => {
    console.error("❌ [RAW_BODY] Error reading raw body:", {
      error: error.message,
      stack: error.stack,
      has_data: hasData,
      has_ended: hasEnded,
    });
    next(error);
  });

  // Safety check: if stream was already consumed, try fallback
  if (req.readableEnded && !hasEnded) {
    console.warn("⚠️ [RAW_BODY] Stream already ended - body may have been consumed");
    if (req.body) {
      (req as any).rawBody = JSON.stringify(req.body);
      console.warn("⚠️ [RAW_BODY] Using stringified req.body as fallback (signature may fail)");
      return next();
    }
  }
};

