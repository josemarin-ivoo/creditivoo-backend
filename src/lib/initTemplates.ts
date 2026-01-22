import { TemplateEngine } from "./templateEngine";

/**
 * Initialize the email template system
 * This should be called when the application starts
 */
export async function initializeEmailTemplates(): Promise<void> {
  try {
    console.log("🔄 Initializing email template system...");

    // Preload all templates
    await TemplateEngine.preloadTemplates();

    // Validate all templates
    const validation = await TemplateEngine.validateAllTemplates();

    if (validation.invalid.length > 0) {
      console.warn(
        "⚠️ Some templates have validation errors:",
        validation.invalid
      );
    }

    console.log(`✅ Email template system initialized successfully`);
    console.log(`📧 Available templates: ${validation.valid.join(", ")}`);
  } catch (error) {
    console.error("❌ Failed to initialize email template system:", error);
    throw error;
  }
}

/**
 * Get template information for debugging
 */
export async function getTemplateInfo(): Promise<{
  available: string[];
  validation: { valid: string[]; invalid: string[] };
}> {
  const available = await TemplateEngine.getAvailableTemplates();
  const validation = await TemplateEngine.validateAllTemplates();

  return {
    available,
    validation,
  };
}
