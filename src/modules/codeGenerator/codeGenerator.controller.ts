import { Request, Response } from "express";
import { CodeGeneratorService } from "./codeGenerator.service";

export class CodeGeneratorController {
  /**
   * Get current time-based code
   * Public endpoint protected by API key
   */
  static async getCurrentCode(req: Request, res: Response) {
    try {
      const code = CodeGeneratorService.getCurrentCode();
      
      res.json({
        code,
        timestamp: Math.floor(Date.now() / 1000),
        timeStep: Math.floor(Math.floor(Date.now() / 1000) / 300),
      });
    } catch (error: any) {
      console.error("[CODE_GENERATOR] Error in getCurrentCode:", error);
      res.status(500).json({
        error: "Failed to generate code",
        message: error.message || "Internal server error",
      });
    }
  }
}

