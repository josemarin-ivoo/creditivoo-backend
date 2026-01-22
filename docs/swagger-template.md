# Swagger Documentation Template

## Cómo documentar endpoints básicos

La manera más simple es agregar comentarios JSDoc directamente en los archivos de rutas. Swagger-jsdoc los detecta automáticamente.

### Template para los 4 endpoints básicos (CRUD)

```typescript
import { Router } from "express";
import { YourController } from "./your.controller";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { tenantMiddleware } from "@middleware/TenantMiddleware";

const router = Router();

/**
 * @swagger
 * tags:
 *   name: YourModule
 *   description: Your module description
 */

/**
 * @swagger
 * /api/your-module:
 *   get:
 *     summary: Get all items
 *     tags: [YourModule]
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
 *         description: List of items
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/YourModel'
 *                 total:
 *                   type: integer
 *                 page:
 *                   type: integer
 *                 pageSize:
 *                   type: integer
 */
router.get("/", authenticateToken, tenantMiddleware, YourController.getAll);

/**
 * @swagger
 * /api/your-module/{id}:
 *   get:
 *     summary: Get item by ID
 *     tags: [YourModule]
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
 *         description: Item found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/YourModel'
 *       404:
 *         description: Item not found
 */
router.get("/:id", authenticateToken, tenantMiddleware, YourController.getById);

/**
 * @swagger
 * /api/your-module:
 *   post:
 *     summary: Create a new item
 *     tags: [YourModule]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateYourModel'
 *     responses:
 *       201:
 *         description: Item created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/YourModel'
 *       400:
 *         description: Bad request
 */
router.post("/", authenticateToken, tenantMiddleware, YourController.create);

/**
 * @swagger
 * /api/your-module/{id}:
 *   put:
 *     summary: Update an item
 *     tags: [YourModule]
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
 *             $ref: '#/components/schemas/UpdateYourModel'
 *     responses:
 *       200:
 *         description: Item updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/YourModel'
 *       404:
 *         description: Item not found
 */
router.put("/:id", authenticateToken, tenantMiddleware, YourController.update);

/**
 * @swagger
 * /api/your-module/{id}:
 *   delete:
 *     summary: Delete an item
 *     tags: [YourModule]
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
 *         description: Item deleted successfully
 *       404:
 *         description: Item not found
 */
router.delete("/:id", authenticateToken, tenantMiddleware, YourController.delete);

export default router;
```

### Agregar schemas en swagger.ts

Agrega los schemas de tus modelos en `swagger.ts`:

```typescript
schemas: {
  YourModel: {
    type: 'object',
    properties: {
      id: { type: 'integer' },
      name: { type: 'string' },
      description: { type: 'string' },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' },
    },
  },
  CreateYourModel: {
    type: 'object',
    required: ['name'],
    properties: {
      name: { type: 'string' },
      description: { type: 'string' },
    },
  },
  UpdateYourModel: {
    type: 'object',
    properties: {
      name: { type: 'string' },
      description: { type: 'string' },
    },
  },
}
```

## Ejemplo completo: Branch Module

Ver `src/modules/branch/branch.routes.ts` para un ejemplo completo.

## Acceso a la documentación

Una vez configurado, accede a:
- **URL**: `http://localhost:3000/api-docs`
- La documentación se genera automáticamente desde los comentarios JSDoc

