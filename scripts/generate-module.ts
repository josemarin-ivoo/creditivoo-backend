#!/usr/bin/env ts-node

const fs = require("fs");
const path = require("path");

// Helper function to capitalize first letter
const capitalize = (str: string): string => {
  return str.charAt(0).toUpperCase() + str.slice(1);
};

// Helper function to convert to camelCase
const toCamelCase = (str: string): string => {
  return str.charAt(0).toLowerCase() + str.slice(1);
};

// Helper function to convert to PascalCase
const toPascalCase = (str: string): string => {
  return str
    .split(/[-_]/)
    .map((word) => capitalize(word))
    .join("");
};

// Get module name from command line
const moduleName = process.argv[2];

if (!moduleName) {
  console.error("❌ Error: Module name is required");
  console.log("Usage: ts-node scripts/generate-module.ts <module-name>");
  process.exit(1);
}   

const ModuleName = toPascalCase(moduleName);
const moduleNameCamel = toCamelCase(moduleName);
const modulePath = path.join(__dirname, "../src/modules", moduleNameCamel);

// Check if module already exists
if (fs.existsSync(modulePath)) {
  console.error(`❌ Error: Module "${moduleNameCamel}" already exists`);
  process.exit(1);
}

// Create module directory
fs.mkdirSync(modulePath, { recursive: true });
console.log(`✅ Created directory: ${modulePath}`);

// Template for routes file
const routesTemplate = `import { Router } from "express";
import { ${ModuleName}Controller } from "./${moduleNameCamel}.controller";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { tenantMiddleware } from "@middleware/TenantMiddleware";
import { branchMiddleware } from "@middleware/BranchMiddleware";

const router = Router();

/**
 * @swagger
 * tags:
 *   name: ${ModuleName}
 *   description: ${ModuleName} management endpoints
 */

/**
 * @swagger
 * /api/${moduleNameCamel}s:
 *   get:
 *     summary: Get all ${moduleNameCamel}s
 *     tags: [${ModuleName}]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *           default: 50
 *     responses:
 *       200:
 *         description: List of ${moduleNameCamel}s
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/${ModuleName}'
 *                 total:
 *                   type: integer
 *                 page:
 *                   type: integer
 *                 pageSize:
 *                   type: integer
 */
router.get(
  "/",
  authenticateToken,
  tenantMiddleware,
  branchMiddleware,
  ${ModuleName}Controller.getAll
);

/**
 * @swagger
 * /api/${moduleNameCamel}s/{id}:
 *   get:
 *     summary: Get ${moduleNameCamel} by ID
 *     tags: [${ModuleName}]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: ${ModuleName} found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/${ModuleName}'
 *       404:
 *         description: ${ModuleName} not found
 */
router.get(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  ${ModuleName}Controller.getById
);

/**
 * @swagger
 * /api/${moduleNameCamel}s:
 *   post:
 *     summary: Create a new ${moduleNameCamel}
 *     tags: [${ModuleName}]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Create${ModuleName}'
 *     responses:
 *       201:
 *         description: ${ModuleName} created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/${ModuleName}'
 *       400:
 *         description: Bad request
 */
router.post(
  "/",
  authenticateToken,
  tenantMiddleware,
  ${ModuleName}Controller.create
);

/**
 * @swagger
 * /api/${moduleNameCamel}s/{id}:
 *   put:
 *     summary: Update a ${moduleNameCamel}
 *     tags: [${ModuleName}]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Update${ModuleName}'
 *     responses:
 *       200:
 *         description: ${ModuleName} updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/${ModuleName}'
 *       404:
 *         description: ${ModuleName} not found
 */
router.put(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  ${ModuleName}Controller.update
);

/**
 * @swagger
 * /api/${moduleNameCamel}s/{id}:
 *   delete:
 *     summary: Delete a ${moduleNameCamel}
 *     tags: [${ModuleName}]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: ${ModuleName} deleted successfully
 *       404:
 *         description: ${ModuleName} not found
 */
router.delete(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  ${ModuleName}Controller.delete
);

/**
 * @swagger
 * /api/${moduleNameCamel}s/soft-delete/{id}:
 *   delete:
 *     summary: Soft delete a ${moduleNameCamel}
 *     tags: [${ModuleName}]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: ${ModuleName} soft deleted successfully
 *       404:
 *         description: ${ModuleName} not found
 */
router.delete(
  "/soft-delete/:id",
  authenticateToken,
  tenantMiddleware,
  ${ModuleName}Controller.softDelete
);

export default router;
`;

// Template for controller file
const controllerTemplate = `import { Request, Response } from "express";
import { ${ModuleName}Service } from "./${moduleNameCamel}.service";

export class ${ModuleName}Controller {
  public static async getAll(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const requestWithTenant = req as any;
      const tenantId = requestWithTenant.tenantId;
      const branchId = requestWithTenant.branchId;
      const { page, pageSize } = req.query;

      const response = await ${ModuleName}Service.getAll(
        tenantId,
        Number(page) || 1,
        Number(pageSize) || 50,
        branchId ? Number(branchId) : undefined
      );

      res.json(response);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async getById(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      if (!req.params.id) {
        res.status(400).json({ error: "${ModuleName} ID is required" });
        return;
      }

      const id = Number(req.params.id);
      const response = await ${ModuleName}Service.getById(id);

      if (!response) {
        res.status(404).json({ error: "${ModuleName} not found" });
        return;
      }

      res.json(response);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async create(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const requestWithTenant = req as any;
      const tenantId = requestWithTenant.tenantId;
      const branchId = requestWithTenant.branchId;

      if (!tenantId) {
        res.status(400).json({ error: "Tenant ID is required" });
        return;
      }

      const data = {
        ...req.body,
        tenantId,
        ...(branchId && { branchId: Number(branchId) }),
      };

      const response = await ${ModuleName}Service.create(data);
      res.status(201).json(response);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async update(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const id = Number(req.params.id);
      const data = req.body;

      const response = await ${ModuleName}Service.update(id, data);

      if (!response) {
        res.status(404).json({ error: "${ModuleName} not found" });
        return;
      }

      res.json(response);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async delete(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const id = Number(req.params.id);
      await ${ModuleName}Service.delete(id);
      res.status(200).json({ message: "${ModuleName} deleted successfully" });
    } catch (error: any) {
      if (error.message?.includes("not found")) {
        res.status(404).json({ error: error.message });
      } else {
        res.status(500).json({ error: error.message });
      }
    }
  }

  public static async softDelete(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const id = Number(req.params.id);
      const response = await ${ModuleName}Service.softDelete(id);

      if (!response) {
        res.status(404).json({ error: "${ModuleName} not found" });
        return;
      }

      res.json(response);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
}
`;

// Template for service file
const serviceTemplate = `import { ${ModuleName} } from "@prisma/client";
import { PaginationRequest } from "@requests/pagination-request";
import {
  PaginationResponse,
  PaginationResponseMapper,
} from "@response/PaginationMapper";
import { ${ModuleName}Repository } from "./${moduleNameCamel}.repository";

export class ${ModuleName}Service {
  static async getAll(
    tenantId: number,
    page: number,
    pageSize: number,
    branchId?: number
  ): Promise<PaginationResponse<${ModuleName}>> {
    const pagination = new PaginationRequest(page, pageSize);
    const total = await ${ModuleName}Repository.count(tenantId, branchId);
    const data = await ${ModuleName}Repository.getAll(
      pagination.skip,
      pagination.take,
      tenantId,
      branchId
    );

    return PaginationResponseMapper.map(
      data,
      pagination.page,
      pagination.pageSize,
      total
    );
  }

  static async getById(id: number): Promise<${ModuleName} | null> {
    return await ${ModuleName}Repository.getById(id);
  }

  static async create(data: any): Promise<${ModuleName}> {
    try {
      return await ${ModuleName}Repository.create(data);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  static async update(
    id: number,
    data: Partial<${ModuleName}>
  ): Promise<${ModuleName} | null> {
    try {
      return await ${ModuleName}Repository.update(id, data);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  static async delete(id: number): Promise<${ModuleName}> {
    try {
      const item = await ${ModuleName}Repository.getById(id);
      if (!item) {
        throw new Error("${ModuleName} not found");
      }
      return await ${ModuleName}Repository.delete(id);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  static async softDelete(id: number): Promise<${ModuleName} | null> {
    try {
      return await ${ModuleName}Repository.softDelete(id);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }
}
`;

// Template for repository file
const repositoryTemplate = `import { ${ModuleName} } from "@prisma/client";
import prisma from "../../prisma/client";

export class ${ModuleName}Repository {
  static async getAll(
    skip: number,
    take: number,
    tenantId: number,
    branchId?: number
  ): Promise<${ModuleName}[]> {
    const where: any = {
      tenantId,
      isDeleted: false,
    };

    if (branchId) {
      where.branchId = branchId;
    }

    return prisma.${moduleNameCamel}.findMany({
      skip,
      take,
      where,
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  static async getById(id: number): Promise<${ModuleName} | null> {
    return prisma.${moduleNameCamel}.findUnique({
      where: { id, isDeleted: false },
    });
  }

  static async create(data: any): Promise<${ModuleName}> {
    return prisma.${moduleNameCamel}.create({
      data,
    });
  }

  static async update(
    id: number,
    data: Partial<${ModuleName}>
  ): Promise<${ModuleName}> {
    return prisma.${moduleNameCamel}.update({
      where: { id },
      data,
    });
  }

  static async delete(id: number): Promise<${ModuleName}> {
    return prisma.${moduleNameCamel}.delete({
      where: { id },
    });
  }

  static async softDelete(id: number): Promise<${ModuleName}> {
    return prisma.${moduleNameCamel}.update({
      where: { id },
      data: { isDeleted: true },
    });
  }

  static async count(tenantId: number, branchId?: number): Promise<number> {
    const where: any = {
      tenantId,
      isDeleted: false,
    };

    if (branchId) {
      where.branchId = branchId;
    }

    return prisma.${moduleNameCamel}.count({
      where,
    });
  }
}
`;

// Template for index file
const indexTemplate = `export { default as ${moduleNameCamel}Routes } from './${moduleNameCamel}.routes';
export { ${ModuleName}Controller } from './${moduleNameCamel}.controller';
export { ${ModuleName}Service } from './${moduleNameCamel}.service';
export { ${ModuleName}Repository } from './${moduleNameCamel}.repository';
`;

// Write all files
const files = [
  { name: `${moduleNameCamel}.routes.ts`, content: routesTemplate },
  { name: `${moduleNameCamel}.controller.ts`, content: controllerTemplate },
  { name: `${moduleNameCamel}.service.ts`, content: serviceTemplate },
  { name: `${moduleNameCamel}.repository.ts`, content: repositoryTemplate },
  { name: `index.ts`, content: indexTemplate },
];

files.forEach(({ name, content }) => {
  const filePath = path.join(modulePath, name);
  fs.writeFileSync(filePath, content);
  console.log(`✅ Created file: ${name}`);
});

console.log(`\n🎉 Module "${moduleNameCamel}" generated successfully!`);
console.log(`\n📝 Next steps:`);
console.log(`1. Add the route to src/routes/index.ts:`);
console.log(`   import { ${moduleNameCamel}Routes } from "../modules/${moduleNameCamel}";`);
console.log(`   router.use("/${moduleNameCamel}s", ${moduleNameCamel}Routes);`);
console.log(`\n2. Add Swagger schemas to swagger.ts (if needed)`);
console.log(`\n3. Update Prisma schema if you need a new model`);
console.log(`\n4. Run: npm run migrate`);

