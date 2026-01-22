import axios, { AxiosInstance } from "axios";
import crypto from "crypto";
import FormData from "form-data";

// Initialize Didit API client
const diditApiKey = process.env.DIDIT_API_KEY;
const diditBaseUrl =
  process.env.DIDIT_BASE_URL || "https://verification.didit.me/v2";

// Create axios instance with default config (for JSON requests)
const diditClient: AxiosInstance = axios.create({
  baseURL: diditBaseUrl,
  headers: {
    accept: "application/json",
    "Content-Type": "application/json",
    "x-api-key": diditApiKey || "",
  },
  timeout: 30000, // 30 seconds
});

// Create axios instance for multipart/form-data requests (for file uploads)
const diditFileClient: AxiosInstance = axios.create({
  baseURL: diditBaseUrl,
  headers: {
    accept: "application/json",
    "x-api-key": diditApiKey || "",
    // Don't set Content-Type, let axios set it with boundary for FormData
  },
  timeout: 60000, // 60 seconds for file uploads
});

export interface CreateSessionRequest {
  workflow_id: string;
  callback?: string; // URL de retorno para webhooks
  vendor_data?: string; // Identificador único del usuario (ej: userId)
  contact_details?: {
    email?: string;
    phone?: string;
  };
  metadata?: Record<string, any>; // Datos adicionales opcionales
}

export interface CreateSessionResponse {
  session_id: string;
  session_number: number;
  session_token: string;
  url: string;
  vendor_data?: string;
  metadata?: Record<string, any> | null;
  status: string;
  callback?: string | null;
  workflow_id: string;
}

export interface SessionDecisionResponse {
  session_id: string;
  status: string;
  decision?: string;
  decision_reason?: string;
  vendor_data?: string;
  metadata?: Record<string, any>;
}

export interface WebhookPayload {
  session_id: string;
  status: string;
  decision?: string;
  decision_reason?: string;
  vendor_data?: string;
  metadata?: Record<string, any>;
  timestamp?: string;
}

// ID Verification Standalone API
export interface IdVerificationRequest {
  front_image: Buffer; // Image file buffer
  back_image?: Buffer; // Image file buffer (optional)
  front_image_mimetype?: string; // e.g., "image/jpeg", "image/png"
  back_image_mimetype?: string; // e.g., "image/jpeg", "image/png"
  country?: string; // ISO country code
  document_type?: string; // e.g., "passport", "id_card", "drivers_license"
}

export interface IdVerificationResponse {
  request_id: string;
  id_verification: {
    status: string; // "Approved", "Declined", etc.
    issuing_state?: string;
    issuing_state_name?: string;
    region?: string | null;
    document_type?: string;
    document_number?: string;
    personal_number?: string;
    date_of_birth?: string;
    age?: number;
    expiration_date?: string;
    date_of_issue?: string;
    first_name?: string;
    last_name?: string;
    full_name?: string;
    gender?: string;
    address?: string;
    formatted_address?: string;
    place_of_birth?: string;
    marital_status?: string | null;
    nationality?: string;
    extra_fields?: Record<string, any>;
    parsed_address?: any;
    portrait_image?: string; // Base64 encoded portrait/face extracted from document
    front_document_image?: string; // Base64 encoded front document image
    back_document_image?: string; // Base64 encoded back document image
    mrz?: any;
    barcodes?: Array<any>;
    warnings?: Array<{
      risk?: string;
      additional_data?: any;
      log_type?: string;
      short_description?: string;
      long_description?: string;
    }>;
  };
  created_at: string;
}

// Face Match Standalone API
export interface FaceMatchRequest {
  reference_image: Buffer; // Image file buffer (face from document)
  probe_image: Buffer; // Image file buffer (selfie)
  reference_image_mimetype?: string; // e.g., "image/jpeg", "image/png"
  probe_image_mimetype?: string; // e.g., "image/jpeg", "image/png"
  threshold?: number; // Similarity threshold (0-1)
}

export interface FaceMatchResponse {
  request_id: string;
  face_match: {
    status: string; // "Approved", "Declined", etc.
    score?: number; // Similarity score (0-100)
    user_image?: {
      entities?: Array<{
        age?: number;
        bbox?: number[];
        confidence?: number;
        gender?: string;
      }>;
      best_angle?: number;
    };
    ref_image?: {
      entities?: Array<{
        age?: number;
        bbox?: number[];
        confidence?: number;
        gender?: string;
      }>;
      best_angle?: number;
    };
    warnings?: Array<any>;
  };
  created_at: string;
}

/**
 * Didit KYC Service
 * Handles KYC verification using Didit API
 */
export class DiditKycService {
  /**
   * Create a new KYC verification session
   * @param request - Session creation parameters
   * @returns Promise with session details including URL for user redirection
   */
  async createSession(
    request: CreateSessionRequest
  ): Promise<CreateSessionResponse> {
    if (!diditApiKey) {
      throw new Error("DIDIT_API_KEY is not configured");
    }

    try {
      const response = await diditClient.post<CreateSessionResponse>(
        "/session/",
        request
      );

      return response.data;
    } catch (error: any) {
      console.error("Didit createSession error:", error);

      if (error.response) {
        throw new Error(
          `Failed to create Didit session: ${error.response.data?.message || error.response.statusText}`
        );
      }

      throw new Error(
        `Failed to create Didit session: ${error.message || "Unknown error"}`
      );
    }
  }

  /**
   * Get session decision/result
   * @param sessionId - Session ID from Didit
   * @returns Promise with session decision details
   */
  async getSessionDecision(
    sessionId: string
  ): Promise<SessionDecisionResponse> {
    if (!diditApiKey) {
      throw new Error("DIDIT_API_KEY is not configured");
    }

    try {
      const response = await diditClient.get<SessionDecisionResponse>(
        `/session/${sessionId}/decision/`
      );

      return response.data;
    } catch (error: any) {
      console.error("Didit getSessionDecision error:", error);

      if (error.response) {
        throw new Error(
          `Failed to get Didit session decision: ${error.response.data?.message || error.response.statusText}`
        );
      }

      throw new Error(
        `Failed to get Didit session decision: ${error.message || "Unknown error"}`
      );
    }
  }

  /**
   * Verify webhook signature using HMAC-SHA256
   * Based on Didit's official documentation: https://docs.didit.me/reference/webhooks
   *
   * @param rawBody - Raw request body as string (must be unparsed JSON)
   * @param signature - Webhook signature from X-Signature header
   * @param timestamp - Timestamp from X-Timestamp header
   * @returns boolean indicating if signature is valid
   */
  verifyWebhookSignature(
    rawBody: string,
    signature: string,
    timestamp?: string
  ): boolean {
    console.log("🔐 [SIGNATURE] Starting signature verification...");

    const webhookSecretKey =
      process.env.DIDIT_WEBHOOK_KEY || process.env.WEBHOOK_SECRET_KEY;

    if (!webhookSecretKey) {
      console.error(
        "❌ [SIGNATURE] DIDIT_WEBHOOK_KEY or WEBHOOK_SECRET_KEY is not configured"
      );
      return false; // Always require webhook key
    }

    console.log("✅ [SIGNATURE] Webhook secret key found", {
      key_length: webhookSecretKey.length,
      key_preview: `${webhookSecretKey.substring(0, 4)}...${webhookSecretKey.substring(webhookSecretKey.length - 4)}`,
    });

    if (!signature) {
      console.error("❌ [SIGNATURE] Webhook signature is missing");
      return false;
    }

    console.log("📝 [SIGNATURE] Signature received", {
      signature_length: signature.length,
      signature_preview: `${signature.substring(0, 20)}...${signature.substring(signature.length - 10)}`,
    });

    // Validate timestamp if provided (must be within 5 minutes)
    if (timestamp) {
      const currentTime = Math.floor(Date.now() / 1000);
      const incomingTime = parseInt(timestamp, 10);

      console.log("⏰ [SIGNATURE] Timestamp validation:", {
        current_time: currentTime,
        incoming_time: incomingTime,
        incoming_time_readable: new Date(incomingTime * 1000).toISOString(),
      });

      if (isNaN(incomingTime)) {
        console.error("❌ [SIGNATURE] Invalid timestamp format:", timestamp);
        return false;
      }

      const timeDifference = Math.abs(currentTime - incomingTime);
      console.log("⏱️ [SIGNATURE] Time difference:", {
        difference_seconds: timeDifference,
        difference_minutes: (timeDifference / 60).toFixed(2),
        is_valid: timeDifference <= 300,
      });

      if (timeDifference > 300) {
        // 5 minutes = 300 seconds
        console.error("❌ [SIGNATURE] Request timestamp is stale", {
          difference_seconds: timeDifference,
          difference_minutes: (timeDifference / 60).toFixed(2),
        });
        return false;
      }

      console.log("✅ [SIGNATURE] Timestamp is valid");
    } else {
      console.warn(
        "⚠️ [SIGNATURE] No timestamp provided (optional but recommended)"
      );
    }

    try {
      console.log("🔧 [SIGNATURE] Calculating expected signature...");
      console.log("📄 [SIGNATURE] Raw body used for calculation:", {
        length: rawBody.length,
        first_50_chars: rawBody.substring(0, 50),
        last_50_chars: rawBody.substring(rawBody.length - 50),
      });

      // Calculate expected signature using HMAC-SHA256 with hex encoding (as per Didit docs)
      const hmac = crypto.createHmac("sha256", webhookSecretKey);
      const expectedSignature = hmac.update(rawBody).digest("hex");

      console.log("🔑 [SIGNATURE] Signature calculation result:", {
        expected_length: expectedSignature.length,
        expected_preview: `${expectedSignature.substring(0, 20)}...${expectedSignature.substring(expectedSignature.length - 10)}`,
        provided_length: signature.length,
        provided_preview: `${signature.substring(0, 20)}...${signature.substring(signature.length - 10)}`,
      });

      // Compare signatures using constant-time comparison to prevent timing attacks
      const expectedSignatureBuffer = Buffer.from(expectedSignature, "utf8");
      const providedSignatureBuffer = Buffer.from(signature, "utf8");

      if (expectedSignatureBuffer.length !== providedSignatureBuffer.length) {
        console.error("❌ [SIGNATURE] Signature length mismatch", {
          expected_length: expectedSignatureBuffer.length,
          provided_length: providedSignatureBuffer.length,
        });
        return false;
      }

      const isValid = crypto.timingSafeEqual(
        expectedSignatureBuffer,
        providedSignatureBuffer
      );

      if (!isValid) {
        console.error("❌ [SIGNATURE] Signature verification FAILED", {
          expected_full: expectedSignature,
          provided_full: signature,
          match: false,
        });
      } else {
        console.log("✅ [SIGNATURE] Signature verification SUCCESSFUL");
      }

      return isValid;
    } catch (error: any) {
      console.error("❌ [SIGNATURE] Error verifying webhook signature:", {
        error: error.message,
        stack: error.stack,
      });
      return false;
    }
  }

  /**
   * Validate session ID format
   */
  isValidSessionId(sessionId: string): boolean {
    // Didit session IDs are typically UUIDs or alphanumeric strings
    return /^[a-zA-Z0-9_-]+$/.test(sessionId) && sessionId.length > 0;
  }

  /**
   * ID Verification Standalone API
   * Verifies identity documents by submitting images of the document's front and back sides
   * @param request - ID verification request with image file buffers
   * @returns Promise with verification result including extracted data
   */
  async verifyIdDocument(
    request: IdVerificationRequest
  ): Promise<IdVerificationResponse> {
    if (!diditApiKey) {
      throw new Error("DIDIT_API_KEY is not configured");
    }

    try {
      // Create FormData for multipart/form-data request
      const formData = new FormData();

      // Add front image as file
      formData.append("front_image", request.front_image, {
        filename: "document-front.jpg",
        contentType: request.front_image_mimetype || "image/jpeg",
      });

      // Add back image if provided
      if (request.back_image) {
        formData.append("back_image", request.back_image, {
          filename: "document-back.jpg",
          contentType: request.back_image_mimetype || "image/jpeg",
        });
      }

      // Add optional fields
      if (request.country) {
        formData.append("country", request.country);
      }

      if (request.document_type) {
        formData.append("document_type", request.document_type);
      }

      console.log(
        "[DIDIT_ID_VERIFY] Sending ID verification request to Didit..."
      );

      const response = await diditFileClient.post<IdVerificationResponse>(
        "/id-verification/",
        formData,
        {
          headers: formData.getHeaders(),
          timeout: 60000, // 60 seconds timeout for document verification
        }
      );

      console.log("[DIDIT_ID_VERIFY] ✅ Success response from Didit:", {
        status: response.status,
        statusText: response.statusText,
        request_id: response.data?.request_id,
        id_verification_status: response.data?.id_verification?.status,
        id_verification_result: response.data?.id_verification,
        full_response: JSON.stringify(response.data, null, 2),
      });

      return response.data;
    } catch (error: any) {
      console.error(
        "[DIDIT_ID_VERIFY] ❌ Error from Didit ID Verification API:",
        {
          error_message: error.message,
          error_stack: error.stack,
        }
      );

      if (error.response) {
        // Didit returned an error response
        const errorData = error.response.data;
        const statusCode = error.response.status;
        const statusText = error.response.statusText;

        console.error("[DIDIT_ID_VERIFY] ❌ Didit API Error Response:", {
          status_code: statusCode,
          status_text: statusText,
          error_data: errorData,
          error_message:
            errorData?.message ||
            errorData?.error ||
            errorData?.detail ||
            statusText,
          full_error_response: JSON.stringify(errorData, null, 2),
          error_headers: error.response.headers,
        });

        throw new Error(
          `Failed to verify ID document (Status ${statusCode}): ${errorData?.message || errorData?.error || errorData?.detail || statusText}`
        );
      }

      if (error.request) {
        // Request was made but no response received
        console.error("[DIDIT_ID_VERIFY] ❌ No response from Didit API:", {
          request_config: error.config,
          timeout: error.code === "ECONNABORTED",
        });
        throw new Error(
          `Failed to verify ID document: No response from Didit API (${error.message || "Request timeout"})`
        );
      }

      // Error setting up the request
      console.error("[DIDIT_ID_VERIFY] ❌ Request setup error:", {
        error_message: error.message,
        error_stack: error.stack,
      });

      throw new Error(
        `Failed to verify ID document: ${error.message || "Unknown error"}`
      );
    }
  }

  /**
   * Face Match Standalone API
   * Compares two facial images to determine if they belong to the same person
   * @param request - Face match request with image file buffers
   * @returns Promise with face match result including similarity score
   */
  async matchFaces(request: FaceMatchRequest): Promise<FaceMatchResponse> {
    if (!diditApiKey) {
      throw new Error("DIDIT_API_KEY is not configured");
    }

    try {
      // Create FormData for multipart/form-data request
      const formData = new FormData();

      formData.append("ref_image", request.reference_image, {
        filename: "reference-face.jpg",
        contentType: request.reference_image_mimetype || "image/jpeg",
      });

      // Add probe image (selfie) - Didit expects "user_image"
      formData.append("user_image", request.probe_image, {
        filename: "selfie.jpg",
        contentType: request.probe_image_mimetype || "image/jpeg",
      });

      // Add optional threshold
      if (request.threshold !== undefined) {
        formData.append("threshold", request.threshold.toString());
      }

      console.log("[DIDIT_FACE_MATCH] Sending face match request to Didit...");

      const response = await diditFileClient.post<FaceMatchResponse>(
        "/face-match/",
        formData,
        {
          headers: formData.getHeaders(),
          timeout: 30000, // 30 seconds timeout for face match
        }
      );

      console.log("[DIDIT_FACE_MATCH] ✅ Success response from Didit:", {
        status: response.status,
        statusText: response.statusText,
        request_id: response.data?.request_id,
        face_match_status: response.data?.face_match?.status,
        face_match_score: response.data?.face_match?.score,
        face_match_result: response.data?.face_match,
        full_response: JSON.stringify(response.data, null, 2),
      });

      return response.data;
    } catch (error: any) {
      console.error("[DIDIT_FACE_MATCH] ❌ Error from Didit Face Match API:", {
        error_message: error.message,
        error_stack: error.stack,
      });

      if (error.response) {
        // Didit returned an error response
        const errorData = error.response.data;
        const statusCode = error.response.status;
        const statusText = error.response.statusText;

        console.error("[DIDIT_FACE_MATCH] ❌ Didit API Error Response:", {
          status_code: statusCode,
          status_text: statusText,
          error_data: errorData,
          error_message:
            errorData?.message ||
            errorData?.error ||
            errorData?.detail ||
            statusText,
          full_error_response: JSON.stringify(errorData, null, 2),
          error_headers: error.response.headers,
        });

        throw new Error(
          `Failed to match faces (Status ${statusCode}): ${errorData?.message || errorData?.error || errorData?.detail || statusText}`
        );
      }

      if (error.request) {
        // Request was made but no response received
        console.error("[DIDIT_FACE_MATCH] ❌ No response from Didit API:", {
          request_config: error.config,
          timeout: error.code === "ECONNABORTED",
        });
        throw new Error(
          `Failed to match faces: No response from Didit API (${error.message || "Request timeout"})`
        );
      }

      // Error setting up the request
      console.error("[DIDIT_FACE_MATCH] ❌ Request setup error:", {
        error_message: error.message,
        error_stack: error.stack,
      });

      throw new Error(
        `Failed to match faces: ${error.message || "Unknown error"}`
      );
    }
  }
}
