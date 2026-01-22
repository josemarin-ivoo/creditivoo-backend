import Handlebars from "handlebars";
import fs from "fs";
import path from "path";

export interface TemplateData {
  [key: string]: any;
}

export class TemplateEngine {
  private static templates: Map<string, HandlebarsTemplateDelegate> = new Map();
  private static templatesDir = path.join(
    process.cwd(),
    "src",
    "templates",
    "emails"
  );

  /**
   * Register a custom Handlebars helper
   */
  static registerHelper(name: string, helper: Handlebars.HelperDelegate): void {
    Handlebars.registerHelper(name, helper);
  }

  /**
   * Register a partial template
   */
  static registerPartial(name: string, partial: string): void {
    Handlebars.registerPartial(name, partial);
  }

  /**
   * Load and compile a template from file
   */
  static async loadTemplate(
    templateName: string
  ): Promise<HandlebarsTemplateDelegate> {
    // Check if template is already compiled
    if (this.templates.has(templateName)) {
      return this.templates.get(templateName)!;
    }

    const templatePath = path.join(this.templatesDir, `${templateName}.hbs`);

    try {
      // Read template file
      const templateContent = await fs.promises.readFile(templatePath, "utf-8");

      // Compile template
      const compiledTemplate = Handlebars.compile(templateContent);

      // Cache the compiled template
      this.templates.set(templateName, compiledTemplate);

      return compiledTemplate;
    } catch (error) {
      throw new Error(
        `Failed to load template '${templateName}': ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  /**
   * Render a template with data
   */
  static async render(
    templateName: string,
    data: TemplateData
  ): Promise<string> {
    try {
      const template = await this.loadTemplate(templateName);
      return template(data);
    } catch (error) {
      throw new Error(
        `Failed to render template '${templateName}': ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  /**
   * Get list of available templates
   */
  static async getAvailableTemplates(): Promise<string[]> {
    try {
      const files = await fs.promises.readdir(this.templatesDir);
      return files
        .filter((file) => file.endsWith(".hbs"))
        .map((file) => file.replace(".hbs", ""));
    } catch (error) {
      console.error("Failed to read templates directory:", error);
      return [];
    }
  }

  /**
   * Clear template cache
   */
  static clearCache(): void {
    this.templates.clear();
  }

  /**
   * Preload all templates
   */
  static async preloadTemplates(): Promise<void> {
    try {
      const templateNames = await this.getAvailableTemplates();

      for (const templateName of templateNames) {
        await this.loadTemplate(templateName);
      }

      console.log(`✅ Preloaded ${templateNames.length} email templates`);
    } catch (error) {
      console.error("Failed to preload templates:", error);
    }
  }

  /**
   * Validate template syntax
   */
  static async validateTemplate(templateName: string): Promise<boolean> {
    try {
      await this.loadTemplate(templateName);
      return true;
    } catch (error) {
      console.error(`Template validation failed for '${templateName}':`, error);
      return false;
    }
  }

  /**
   * Validate all templates
   */
  static async validateAllTemplates(): Promise<{
    valid: string[];
    invalid: string[];
  }> {
    const templateNames = await this.getAvailableTemplates();
    const valid: string[] = [];
    const invalid: string[] = [];

    for (const templateName of templateNames) {
      const isValid = await this.validateTemplate(templateName);
      if (isValid) {
        valid.push(templateName);
      } else {
        invalid.push(templateName);
      }
    }

    return { valid, invalid };
  }
}

// Register common helpers
TemplateEngine.registerHelper(
  "formatDate",
  function (date: string | Date, format: string = "DD/MM/YYYY") {
    const d = new Date(date);
    return d.toLocaleDateString("es-ES");
  }
);

TemplateEngine.registerHelper(
  "formatCurrency",
  function (amount: number, currency: string = "USD") {
    return new Intl.NumberFormat("es-VE", {
      style: "currency",
      currency: currency,
    }).format(amount);
  }
);

TemplateEngine.registerHelper("uppercase", function (text: string) {
  return text.toUpperCase();
});

TemplateEngine.registerHelper("lowercase", function (text: string) {
  return text.toLowerCase();
});

TemplateEngine.registerHelper("capitalize", function (text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
});

// Register conditional helpers
TemplateEngine.registerHelper(
  "ifEquals",
  function (
    this: any,
    arg1: any,
    arg2: any,
    options: Handlebars.HelperOptions
  ) {
    return arg1 === arg2 ? options.fn(this) : options.inverse(this);
  }
);

TemplateEngine.registerHelper(
  "ifNotEquals",
  function (
    this: any,
    arg1: any,
    arg2: any,
    options: Handlebars.HelperOptions
  ) {
    return arg1 !== arg2 ? options.fn(this) : options.inverse(this);
  }
);
