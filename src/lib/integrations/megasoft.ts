import axios, { AxiosInstance } from "axios";

// MegaSoft API Configuration
const MEGASOFT_BASE_URL =
  process.env.MEGASOFT_BASE_URL || "https://paytest.megasoft.com.ve/action";
const MEGASOFT_COD_AFILIACION =
  process.env.MEGASOFT_COD_AFILIACION || "20250811";
const MEGASOFT_USER = process.env.MEGASOFT_USER || "ivoouniv";
const MEGASOFT_PASSWORD = process.env.MEGASOFT_PASSWORD || "Caracas123.1";

// Create axios instance for MegaSoft API
const megasoftClient: AxiosInstance = axios.create({
  baseURL: MEGASOFT_BASE_URL,
  headers: {
    "Content-Type": "text/xml", // MegaSoft requires text/xml according to documentation
  },
  timeout: 30000, // 30 seconds
});

export interface MegaSoftPreRegisterRequest {
  factura: string; // Invoice/reference number (required)
  monto: number; // Amount (required)
  nombre?: string; // Customer name (optional according to MegaSoft docs)
  tipo?: string; // Document type (V/J/G/E/P) (optional according to MegaSoft docs)
  cedula_rif?: string; // Document/ID number without the letter (optional according to MegaSoft docs)
}

export interface MegaSoftPreRegisterResponse {
  referencia: string; // Reference number returned by MegaSoft
  paymentUrl: string; // Full payment URL for WebView
}

export interface MegaSoftQueryStatusRequest {
  control: string; // Reference number from pre-register (required)
  tipo?: string; // Transaction type (optional: CREDITO, C2P, P2C, ZELLE, etc.)
}

export interface MegaSoftQueryStatusResponse {
  estado: string; // A = Aprobada, P = Pendiente, C = Pendiente, R = Rechazada
  codigo?: string;
  descripcion?: string;
  authid?: string;
  authname?: string;
  referencia?: string;
  monto?: number;
  factura?: string;
  seqnum?: string; // Sequence number from MegaSoft response
  voucher?: string; // Cleaned voucher content without CDATA wrapper and HTML tags
  rawXml?: string; // Full XML response for audit
}

/**
 * Sanitize invoice number to only contain letters and numbers
 * MegaSoft only accepts alphanumeric characters (no special characters, spaces, or hyphens)
 * @param factura - Invoice number to sanitize
 * @returns Sanitized invoice number with only letters and numbers
 */
export function sanitizeFactura(factura: string): string {
  if (!factura || typeof factura !== "string") {
    throw new Error("Factura must be a non-empty string");
  }

  // Remove all characters that are not letters (a-z, A-Z) or numbers (0-9)
  // Also trim whitespace and remove any invisible characters
  const sanitized = factura
    .trim()
    .replace(/[^a-zA-Z0-9]/g, "")
    .replace(/\s+/g, ""); // Remove any remaining whitespace

  if (!sanitized || sanitized.length === 0) {
    throw new Error(
      `Invalid factura: "${factura}" - must contain at least one letter or number after sanitization`
    );
  }

  // MegaSoft typically accepts up to 20-30 characters, but let's be safe with 20
  const maxLength = 20;
  if (sanitized.length > maxLength) {
    console.warn(
      `[MEGASOFT] Factura too long (${sanitized.length} chars), truncating to ${maxLength} chars: "${sanitized}"`
    );
    return sanitized.substring(0, maxLength);
  }

  return sanitized;
}

/**
 * MegaSoft Payment Gateway Service
 * Handles payment order generation via MegaSoft API
 */
export class MegaSoftService {
  /**
   * Generate Basic Auth header
   */
  private static getAuthHeader(): string {
    const credentials = `${MEGASOFT_USER}:${MEGASOFT_PASSWORD}`;
    return Buffer.from(credentials).toString("base64");
  }

  /**
   * Generate XML request body for pre-register
   * According to MegaSoft docs: nombre, tipo, cedula_rif are optional
   */
  private static generateXmlBody(request: MegaSoftPreRegisterRequest): string {
    // Ensure factura is trimmed and contains only alphanumeric characters
    // Double-check sanitization to be absolutely sure
    const facturaClean = String(request.factura)
      .trim()
      .replace(/[^a-zA-Z0-9]/g, "")
      .replace(/\s+/g, "");

    if (!/^[a-zA-Z0-9]+$/.test(facturaClean)) {
      throw new Error(
        `Invalid factura format after cleaning: "${facturaClean}" (original: "${request.factura}")`
      );
    }

    let xml = `<request>
    <cod_afiliacion>${MEGASOFT_COD_AFILIACION}</cod_afiliacion>
    <factura>${facturaClean}</factura>
    <monto>${request.monto.toFixed(2)}</monto>`;

    // Optional fields (only include if provided)
    if (request.nombre) {
      // Trim and escape XML special characters in nombre
      const nombreEscaped = String(request.nombre)
        .trim()
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
      xml += `\n    <nombre>${nombreEscaped}</nombre>`;
    }
    if (request.tipo) {
      // Ensure tipo is exactly one character, trimmed
      const tipoTrimmed = String(request.tipo).trim();
      if (tipoTrimmed.length === 1) {
        xml += `\n    <tipo>${tipoTrimmed}</tipo>`;
      } else {
        console.warn(
          `[MEGASOFT] Invalid tipo length: "${tipoTrimmed}" (expected 1 character, got ${tipoTrimmed.length}). Skipping tipo field.`
        );
      }
    }
    if (request.cedula_rif) {
      // Trim cedula_rif and ensure it's only numbers
      const cedulaTrimmed = String(request.cedula_rif).trim();
      if (/^\d+$/.test(cedulaTrimmed)) {
        xml += `\n    <cedula_rif>${cedulaTrimmed}</cedula_rif>`;
      } else {
        console.warn(
          `[MEGASOFT] Invalid cedula_rif format: "${cedulaTrimmed}" (expected only digits). Skipping cedula_rif field.`
        );
      }
    }

    xml += `\n</request>`;

    console.log("[MEGASOFT] Generated XML body:", xml);

    return xml;
  }

  /**
   * Pre-register a payment order with MegaSoft
   * @param request - Payment order details
   * @returns Promise with reference number and payment URL
   */
  static async preRegisterPayment(
    request: MegaSoftPreRegisterRequest
  ): Promise<MegaSoftPreRegisterResponse> {
    if (!MEGASOFT_USER || !MEGASOFT_PASSWORD) {
      throw new Error("MEGASOFT_USER and MEGASOFT_PASSWORD are not configured");
    }

    try {
      // Validate and sanitize factura before sending to MegaSoft
      // MegaSoft only accepts letters and numbers
      const originalFactura = request.factura;
      const sanitizedFactura = sanitizeFactura(request.factura);

      // If factura was modified, log a warning
      if (originalFactura !== sanitizedFactura) {
        console.warn(
          `[MEGASOFT] Factura sanitized: "${originalFactura}" -> "${sanitizedFactura}"`
        );
      }

      // Create sanitized request
      const sanitizedRequest: MegaSoftPreRegisterRequest = {
        ...request,
        factura: sanitizedFactura,
      };

      const xmlBody = this.generateXmlBody(sanitizedRequest);
      const authHeader = this.getAuthHeader();

      console.log("[MEGASOFT] Pre-registering payment order:", {
        factura: sanitizedFactura,
        facturaLength: sanitizedFactura.length,
        facturaRegexTest: /^[a-zA-Z0-9]+$/.test(sanitizedFactura),
        originalFactura:
          originalFactura !== sanitizedFactura ? originalFactura : undefined,
        monto: request.monto,
        nombre: request.nombre,
        tipo: request.tipo,
        cedula_rif: request.cedula_rif,
      });

      console.log("[MEGASOFT] XML body length:", xmlBody.length);
      console.log(
        "[MEGASOFT] XML body (first 500 chars):",
        xmlBody.substring(0, 500)
      );

      const response = await megasoftClient.post(
        "/paymentgatewayuniversal-prereg",
        xmlBody,
        {
          headers: {
            Authorization: `Basic ${authHeader}`,
          },
          responseType: "text", // MegaSoft returns plain text, not JSON
        }
      );

      const responseData =
        typeof response.data === "string"
          ? response.data.trim()
          : String(response.data || "").trim();

      console.log("[MEGASOFT] Response data:", responseData);
      console.log("[MEGASOFT] Response status:", response.status);
      console.log("[MEGASOFT] Response headers:", response.headers);

      // MegaSoft returns a numeric reference if successful
      if (response.status === 200 && /^\d+$/.test(responseData)) {
        const referencia = responseData;
        // Build payment URL - tipo is optional, only include if provided
        let paymentUrl = `${MEGASOFT_BASE_URL}/paymentgatewayuniversal-data?control=${referencia}`;
        if (sanitizedRequest.tipo) {
          paymentUrl += `&tipo=${sanitizedRequest.tipo}`;
        }

        console.log("[MEGASOFT] ✅ Payment order created successfully:", {
          referencia,
          paymentUrl,
        });

        return {
          referencia,
          paymentUrl,
        };
      } else {
        throw new Error(`Invalid response from MegaSoft: ${responseData}`);
      }
    } catch (error: any) {
      console.error("[MEGASOFT] ❌ Pre-register error:", error);

      // Handle network errors (PG inactive, invalid URL, timeout)
      if (
        error.code === "ECONNREFUSED" ||
        error.code === "ENOTFOUND" ||
        error.code === "ETIMEDOUT"
      ) {
        throw new Error(
          "Detectamos un problema en la plataforma bancaria, intente nuevamente"
        );
      }

      // Handle HTTP errors
      if (error.response) {
        const status = error.response.status;
        const data = error.response.data;

        // Handle timeout errors (408, 504, etc.)
        if (status === 408 || status === 504 || status === 503) {
          throw new Error(
            "La transacción ha excedido el tiempo de espera. Por favor, intente nuevamente"
          );
        }

        // Check if error message indicates invalid factura format
        const errorMessage =
          typeof data === "string" ? data : String(data || "");
        if (
          errorMessage.includes("factura") &&
          (errorMessage.includes("letras") || errorMessage.includes("números"))
        ) {
          throw new Error(
            `Invalid factura format: ${errorMessage}. The invoice number can only contain letters and numbers.`
          );
        }

        // Handle other HTTP errors
        throw new Error(
          `MegaSoft API error (${status}): ${data || error.response.statusText}`
        );
      }

      // Handle request errors (network issues, invalid URL, etc.)
      if (error.request && !error.response) {
        throw new Error(
          "Detectamos un problema en la plataforma bancaria, intente nuevamente"
        );
      }

      throw new Error(
        `Failed to create payment order: ${error.message || "Unknown error"}`
      );
    }
  }

  /**
   * Query payment status using MegaSoft QueryStatus API
   * @param request - Query status request with control and optional tipo
   * @returns Promise with payment status details
   */
  static async queryStatus(
    request: MegaSoftQueryStatusRequest
  ): Promise<MegaSoftQueryStatusResponse> {
    if (!MEGASOFT_USER || !MEGASOFT_PASSWORD) {
      throw new Error("MEGASOFT_USER and MEGASOFT_PASSWORD are not configured");
    }

    try {
      const authHeader = this.getAuthHeader();

      // Build query parameters
      const params = new URLSearchParams();
      params.append("control", request.control);
      if (request.tipo) {
        params.append("tipo", request.tipo);
      }

      console.log("[MEGASOFT] Querying payment status:", {
        control: request.control,
        tipo: request.tipo,
      });

      const response = await megasoftClient.get(
        `/v2-paymentgatewayuniversal-querystatus?${params.toString()}`,
        {
          headers: {
            Authorization: `Basic ${authHeader}`,
          },
          responseType: "text", // MegaSoft returns XML
        }
      );

      const xmlData =
        typeof response.data === "string"
          ? response.data.trim()
          : String(response.data || "").trim();

      console.log("[MEGASOFT] QueryStatus response received:", {
        status: response.status,
        dataLength: xmlData.length,
      });

      // Parse XML response
      const { parseString } = await import("xml2js");
      const parsedXml: any = await new Promise((resolve, reject) => {
        parseString(xmlData, (err: any, result: any) => {
          if (err) {
            return reject(err);
          }
          resolve(result);
        });
      });

      // Extract data from parsed XML
      const responseData = parsedXml.response || parsedXml;
      const estadoRaw =
        responseData.estado?._ ||
        responseData.estado ||
        responseData.estado?.[0]?._ ||
        responseData.estado?.[0];
      const codigoRaw =
        responseData.codigo?._ ||
        responseData.codigo ||
        responseData.codigo?.[0]?._ ||
        responseData.codigo?.[0];
      const descripcionRaw =
        responseData.descripcion?._ ||
        responseData.descripcion ||
        responseData.descripcion?.[0]?._ ||
        responseData.descripcion?.[0];
      const authidRaw =
        responseData.authid?._ ||
        responseData.authid ||
        responseData.authid?.[0]?._ ||
        responseData.authid?.[0];
      const authnameRaw =
        responseData.authname?._ ||
        responseData.authname ||
        responseData.authname?.[0]?._ ||
        responseData.authname?.[0];
      const referenciaRaw =
        responseData.referencia?._ ||
        responseData.referencia ||
        responseData.referencia?.[0]?._ ||
        responseData.referencia?.[0];
      const montoRaw =
        responseData.monto?._ ||
        responseData.monto ||
        responseData.monto?.[0]?._ ||
        responseData.monto?.[0];
      const facturaRaw =
        responseData.factura?._ ||
        responseData.factura ||
        responseData.factura?.[0]?._ ||
        responseData.factura?.[0];
      const seqnumRaw =
        responseData.seqnum?._ ||
        responseData.seqnum ||
        responseData.seqnum?.[0]?._ ||
        responseData.seqnum?.[0];
      // Handle voucher which can be an object with multiple <linea> elements
      let voucherRaw: any = undefined;
      if (responseData.voucher) {
        console.log(
          "[MEGASOFT] Voucher raw structure:",
          JSON.stringify(responseData.voucher, null, 2)
        );

        // Check if voucher has linea array (multiple <linea> elements)
        if (responseData.voucher.linea) {
          // Extract all linea elements and join them
          const lineas = Array.isArray(responseData.voucher.linea)
            ? responseData.voucher.linea
            : [responseData.voucher.linea];

          console.log(
            "[MEGASOFT] Voucher lineas:",
            JSON.stringify(lineas, null, 2)
          );

          voucherRaw = lineas
            .map((linea: any) => {
              // Extract text from linea (could be string or object with _ property)
              let text: string;
              if (typeof linea === "string") {
                text = linea;
              } else if (linea?._) {
                text =
                  typeof linea._ === "string" ? linea._ : String(linea._ || "");
              } else if (Array.isArray(linea)) {
                text = linea
                  .map((l: any) => {
                    if (typeof l === "string") return l;
                    if (l?._)
                      return typeof l._ === "string" ? l._ : String(l._ || "");
                    return String(l || "");
                  })
                  .join("");
              } else {
                text = String(linea || "");
              }
              return text.trim();
            })
            .filter((line: string) => line && line.length > 0)
            .join(" ");

          // Ensure it's a string
          voucherRaw =
            typeof voucherRaw === "string"
              ? voucherRaw
              : String(voucherRaw || "");
        } else if (responseData.voucher._) {
          // CDATA content
          voucherRaw = responseData.voucher._;
        } else if (typeof responseData.voucher === "string") {
          voucherRaw = responseData.voucher;
        } else if (Array.isArray(responseData.voucher)) {
          // If it's an array, try to extract from first element
          const firstVoucher = responseData.voucher[0];
          if (firstVoucher?.linea) {
            const lineas = Array.isArray(firstVoucher.linea)
              ? firstVoucher.linea
              : [firstVoucher.linea];
            voucherRaw = lineas
              .map((linea: any) => {
                let text: string;
                if (typeof linea === "string") {
                  text = linea;
                } else if (linea?._) {
                  text =
                    typeof linea._ === "string"
                      ? linea._
                      : String(linea._ || "");
                } else {
                  text = String(linea || "");
                }
                return text.trim();
              })
              .filter((line: string) => line && line.length > 0)
              .join(" ");
            voucherRaw =
              typeof voucherRaw === "string"
                ? voucherRaw
                : String(voucherRaw || "");
          } else {
            const extracted = firstVoucher?._ || firstVoucher;
            voucherRaw =
              typeof extracted === "string"
                ? extracted
                : String(extracted || "");
          }
        } else {
          // Fallback to standard extraction
          voucherRaw =
            responseData.voucher?._ ||
            (typeof responseData.voucher === "object"
              ? JSON.stringify(responseData.voucher)
              : String(responseData.voucher || ""));
        }

        console.log("[MEGASOFT] Voucher extracted:", voucherRaw);
        console.log("[MEGASOFT] Voucher type:", typeof voucherRaw);
      }

      // Convert to strings and clean up
      const estado = estadoRaw ? String(estadoRaw).trim() : "";
      const codigo = codigoRaw ? String(codigoRaw).trim() : undefined;
      const descripcion = descripcionRaw
        ? String(descripcionRaw).trim()
        : undefined;
      const authid = authidRaw ? String(authidRaw).trim() : undefined;
      const authname = authnameRaw ? String(authnameRaw).trim() : undefined;
      const referencia = referenciaRaw
        ? String(referenciaRaw).trim()
        : undefined;
      const factura = facturaRaw ? String(facturaRaw).trim() : undefined;
      const seqnum = seqnumRaw ? String(seqnumRaw).trim() : undefined;
      const monto = montoRaw ? parseFloat(String(montoRaw)) : undefined;

      // Clean voucher: remove CDATA wrapper and HTML tags
      let voucher: string | undefined = undefined;
      if (voucherRaw) {
        // Ensure voucherRaw is a string before processing
        let voucherContent: string;
        if (typeof voucherRaw === "string") {
          voucherContent = voucherRaw.trim();
        } else if (typeof voucherRaw === "object") {
          // If it's still an object, try to extract meaningful content
          console.warn(
            "[MEGASOFT] Voucher is still an object, attempting to stringify:",
            voucherRaw
          );
          voucherContent = JSON.stringify(voucherRaw).trim();
        } else {
          voucherContent = String(voucherRaw).trim();
        }

        // Remove CDATA wrapper if present
        voucherContent = voucherContent
          .replace(/<!\[CDATA\[/gi, "")
          .replace(/\]\]>/g, "");

        // Remove HTML tags
        voucherContent = voucherContent.replace(/<[^>]*>/g, "");

        // Decode HTML entities
        voucherContent = voucherContent
          .replace(/&amp;/g, "&")
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/&quot;/g, '"')
          .replace(/&apos;/g, "'")
          .replace(/&#39;/g, "'")
          .replace(/&nbsp;/g, " ");

        // Replace underscores with spaces for better readability
        voucherContent = voucherContent.replace(/_/g, " ");

        // Clean up extra whitespace but preserve line breaks
        voucherContent = voucherContent
          .split("\n")
          .map((line) => line.trim())
          .filter((line) => line.length > 0)
          .join(" ")
          .trim();

        // Final check: ensure voucher is always a string
        voucher =
          voucherContent.length > 0 && typeof voucherContent === "string"
            ? voucherContent
            : undefined;

        console.log("[MEGASOFT] Final voucher value:", voucher);
        console.log("[MEGASOFT] Final voucher type:", typeof voucher);
      }

      if (!estado) {
        throw new Error("Invalid response from MegaSoft: estado not found");
      }

      const result: MegaSoftQueryStatusResponse = {
        estado: estado.toUpperCase(),
        codigo: codigo,
        descripcion: descripcion,
        authid: authid,
        authname: authname,
        referencia: referencia,
        monto: monto,
        factura: factura,
        seqnum: seqnum,
        rawXml: xmlData,
        voucher: voucher,
      };

      console.log("[MEGASOFT] ✅ QueryStatus parsed successfully:", {
        estado: result.estado,
        codigo: result.codigo,
        descripcion: result.descripcion,
      });

      return result;
    } catch (error: any) {
      console.error("[MEGASOFT] ❌ QueryStatus error:", error);

      // Handle network errors (PG inactive, invalid URL, timeout)
      if (
        error.code === "ECONNREFUSED" ||
        error.code === "ENOTFOUND" ||
        error.code === "ETIMEDOUT"
      ) {
        throw new Error(
          "Detectamos un problema en la plataforma bancaria, intente nuevamente"
        );
      }

      // Handle HTTP errors
      if (error.response) {
        const status = error.response.status;
        const data = error.response.data;

        // Handle timeout errors (408, 504, etc.)
        if (status === 408 || status === 504 || status === 503) {
          throw new Error(
            "La transacción ha excedido el tiempo de espera. Por favor, intente nuevamente"
          );
        }

        // Handle other HTTP errors
        throw new Error(
          `MegaSoft API error (${status}): ${data || error.response.statusText}`
        );
      }

      // Handle request errors (network issues, invalid URL, etc.)
      if (error.request && !error.response) {
        throw new Error(
          "Detectamos un problema en la plataforma bancaria, intente nuevamente"
        );
      }

      throw new Error(
        `Failed to query payment status: ${error.message || "Unknown error"}`
      );
    }
  }
}
