# Fix para el error de FinancingType.userId en producción

## Problema

El Prisma Client en producción fue generado con una versión anterior del schema que incluía `userId` en `FinancingType`. Este campo ya no existe en el schema actual, causando el error:

```
The column `FinancingType.userId` does not exist in the current database.
```

## Solución

### Opción 1: Regenerar Prisma Client (Recomendado)

Ejecuta en el contenedor de producción:

```bash
docker exec ivoo-be npx prisma generate
```

Luego reinicia la aplicación:

```bash
docker restart ivoo-be
# o si usas PM2:
docker exec ivoo-be pm2 restart all
```

### Opción 2: Aplicar migraciones y regenerar

Si las migraciones no están aplicadas en producción:

```bash
# 1. Aplicar migraciones pendientes
docker exec ivoo-be npx prisma migrate deploy

# 2. Regenerar Prisma Client
docker exec ivoo-be npx prisma generate

# 3. Reiniciar la aplicación
docker restart ivoo-be
```

### Opción 3: Si usas Docker Compose

```bash
docker-compose exec ivoo-be npx prisma generate
docker-compose restart ivoo-be
```

## Verificación

Después de regenerar, verifica que el error ya no aparece en los logs:

```bash
docker logs -f ivoo-be
```

## Nota

El schema ya está correcto (sin `userId` en `FinancingType`). Solo necesitas regenerar el Prisma Client para que refleje los cambios del schema.
