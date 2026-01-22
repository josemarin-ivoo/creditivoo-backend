import crypto from "crypto";

/**
 * Generate a time-based code using SHA-256 hash
 * Algorithm matches Java implementation:
 * 1. Get current time in seconds (epoch)
 * 2. Divide by 300 (5-minute time step)
 * 3. Concatenate secret + timeStep
 * 4. Calculate SHA-256 hash
 * 5. Take first 4 bytes
 * 6. Convert to number and modulo 1000000
 * 7. Format as 6-digit string with leading zeros
 *
 * @returns 6-digit code string
 */
export class CodeGeneratorService {
  private static readonly SECRET = "fdlpro123!";
  private static readonly TIME_STEP_SECONDS = 300; // 5 minutes
  private static readonly CODE_LENGTH = 6;
  private static readonly MODULO = 1000000;

  static getCurrentCode(): string {
    try {
      // Get current time in seconds (epoch)
      const currentTime = Math.floor(Date.now() / 1000);

      // Calculate time step (divide by 300 seconds = 5 minutes)
      const timeStep = Math.floor(currentTime / this.TIME_STEP_SECONDS);

      // Concatenate secret + timeStep
      const data = `${this.SECRET}${timeStep}`;

      // Calculate SHA-256 hash
      const hash = crypto.createHash("sha256").update(data).digest();

      // Take first 4 bytes
      const truncatedHash = hash.slice(0, 4);

      // Convert to BigInt and calculate modulo
      const num =
        BigInt(`0x${truncatedHash.toString("hex")}`) % BigInt(this.MODULO);

      // Format as 6-digit string with leading zeros
      const code = num.toString().padStart(this.CODE_LENGTH, "0");

      return code;
    } catch (error: any) {
      console.error("[CODE_GENERATOR] Error generating code:", error);
      // Return fallback code (same as Java implementation)
      return "902717";
    }
  }
}
