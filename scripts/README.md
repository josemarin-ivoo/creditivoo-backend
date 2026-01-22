# Scripts de Generación

## Generar un Módulo Completo

Este script genera automáticamente toda la estructura de un módulo con los 4 endpoints básicos (CRUD) completamente documentados con Swagger.

### Uso

```bash
npm run generate:module <nombre-modulo>
```

### Ejemplo

```bash
npm run generate:module category
```

Esto generará:
- `src/modules/category/category.routes.ts` - Rutas con documentación Swagger
- `src/modules/category/category.controller.ts` - Controlador con todos los métodos
- `src/modules/category/category.service.ts` - Servicio con lógica de negocio
- `src/modules/category/category.repository.ts` - Repositorio con acceso a datos
- `src/modules/category/index.ts` - Archivo de exportación

### Características Generadas

✅ **4 Endpoints Básicos:**
- `GET /api/{module}s` - Listar todos (con paginación)
- `GET /api/{module}s/:id` - Obtener por ID
- `POST /api/{module}s` - Crear nuevo
- `PUT /api/{module}s/:id` - Actualizar
- `DELETE /api/{module}s/:id` - Eliminar (hard delete)
- `DELETE /api/{module}s/soft-delete/:id` - Soft delete

✅ **Documentación Swagger completa** en cada endpoint

✅ **Middleware incluido:**
- `authenticateToken`
- `tenantMiddleware`
- `branchMiddleware`

✅ **Paginación** implementada en el servicio

✅ **Manejo de errores** en todos los controladores

### Próximos Pasos Después de Generar

1. **Agregar la ruta al index principal:**
   ```typescript
   // En src/routes/index.ts
   import { categoryRoutes } from "../modules/category";
   router.use("/categories", categoryRoutes);
   ```

2. **Agregar schemas Swagger (opcional):**
   ```typescript
   // En swagger.ts - components.schemas
   Category: {
     type: 'object',
     properties: {
       id: { type: 'integer' },
       name: { type: 'string' },
       // ... más propiedades
     },
   },
   ```

3. **Actualizar Prisma Schema (si es un nuevo modelo):**
   ```prisma
   model Category {
     id          Int      @id @default(autoincrement())
     name        String
     // ... más campos
   }
   ```

4. **Ejecutar migración:**
   ```bash
   npm run migrate
   ```

### Notas

- El script convierte automáticamente el nombre a camelCase y PascalCase
- Si el módulo ya existe, el script no sobrescribirá archivos
- Todos los archivos siguen los patrones establecidos en el codebase

