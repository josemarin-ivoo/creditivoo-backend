import { Router } from "express";
import { CodeGeneratorController } from "./codeGenerator.controller";
import { validatePublicApiKey } from "@middleware/PublicApiKeyMiddleware";

const router = Router();

/**
 * @swagger
 * /api/code-generator/current:
 *   get:
 *     summary: Get current time-based authentication code
 *     tags: [CodeGenerator]
 *     parameters:
 *       - in: header
 *         name: x-api-key
 *         required: true
 *         schema:
 *           type: string
 *         description: Public API key. Use fdlpro-api-key-2024
 *     responses:
 *       200:
 *         description: Current code generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 code:
 *                   type: string
 *                   description: 6-digit time-based code
 *                   example: "123456"
 *                 timestamp:
 *                   type: number
 *                   description: Current Unix timestamp in seconds
 *                   example: 1704067200
 *                 timeStep:
 *                   type: number
 *                   description: Current time step (timestamp / 300)
 *                   example: 5680224
 *       401:
 *         description: Unauthorized - Invalid or missing API key
 *       500:
 *         description: Server error
 */

// router.get(
//   "/current",
//   validatePublicApiKey,
//   CodeGeneratorController.getCurrentCode
// );

export default router;
