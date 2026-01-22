# Plan de Implementación: Asignación de Crédito Basada en Score

## 📋 Resumen

Sistema para asignar crédito a usuarios basado en un score (1-1000) recibido del cliente, con capacidad de asignación manual adicional y trazabilidad completa del historial.

## 🎯 Objetivos

1. **Asignación Automática**: Recibir score (1-1000) y asignar crédito automáticamente según reglas configurables
2. **Asignación Manual**: Permitir asignación manual de crédito adicional por administradores
3. **Trazabilidad**: Mantener historial completo de cómo se asignó el crédito (score-based vs manual)
4. **Retorno**: Endpoint debe retornar el crédito asignado como número entero

## 🏗️ Arquitectura del Schema

### 1. Modificaciones al Modelo `CreditTransaction`

**Campos a agregar:**
- `source` (enum): Origen de la asignación
  - `SCORE_BASED`: Asignación automática basada en score
  - `MANUAL`: Asignación manual por administrador
  - `SYSTEM`: Asignación automática del sistema (para otros casos)
- `score` (Int?): Score recibido (1-1000) cuando es SCORE_BASED
- `scoreRange` (String?): Rango de score usado (ej: "800-1000") para referencia rápida

**Justificación:**
- Permite diferenciar claramente entre asignación automática y manual
- Almacena el score original para auditoría
- Facilita consultas y reportes

### 2. Nuevo Modelo `CreditScoreConfig`

**Propósito:** Configurar reglas de mapeo score → crédito por tenant

```prisma
model CreditScoreConfig {
  id       Int    @id @default(autoincrement())
  tenantId Int    @unique
  tenant   Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  
  // Configuración de rangos de score
  scoreRanges Json // Array de rangos: [{ min: 800, max: 1000, creditAmount: 5000 }, ...]
  
  // Configuración general
  isEnabled Boolean @default(true)
  defaultCreditAmount Decimal? @default(0.00) // Para scores fuera de rangos definidos
  
  // Metadata
  metadata Json?
  notes    String?
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@index([tenantId])
}
```

**Estructura de `scoreRanges` (JSON):**
```json
[
  {
    "min": 900,
    "max": 1000,
    "creditAmount": 10000,
    "label": "Excelente"
  },
  {
    "min": 800,
    "max": 899,
    "creditAmount": 7500,
    "label": "Muy Bueno"
  },
  {
    "min": 700,
    "max": 799,
    "creditAmount": 5000,
    "label": "Bueno"
  },
  {
    "min": 600,
    "max": 699,
    "creditAmount": 3000,
    "label": "Regular"
  },
  {
    "min": 1,
    "max": 599,
    "creditAmount": 0,
    "label": "Bajo"
  }
]
```

### 3. Campo en `User` para Score Actual

**Agregar a modelo `User`:**
- `currentScore` (Int?): Último score recibido del cliente
- `scoreUpdatedAt` (DateTime?): Fecha de última actualización del score

**Justificación:**
- Permite consulta rápida del score actual del usuario
- Útil para reportes y análisis

## 🔄 Flujo de Funcionamiento

### Flujo 1: Asignación Basada en Score

1. **Cliente envía request** con:
   - `userId` (del token JWT)
   - `score` (1-1000)

2. **Validaciones:**
   - Score debe estar entre 1-1000
   - Usuario debe existir
   - Tenant debe tener `CreditScoreConfig` configurado
   - Verificar si `requiresKycVerification` está activo (si aplica)

3. **Cálculo de Crédito:**
   - Buscar `CreditScoreConfig` del tenant
   - Buscar rango que contiene el score
   - Obtener `creditAmount` del rango
   - Si no hay rango, usar `defaultCreditAmount` o 0

4. **Crear Transacción:**
   - Tipo: `CREDIT_GRANTED`
   - Source: `SCORE_BASED`
   - Amount: crédito calculado
   - Score: score recibido
   - ScoreRange: rango usado (ej: "800-899")
   - BalanceBefore: crédito actual antes de la asignación
   - BalanceAfter: crédito actual + nuevo crédito
   - Description: "Crédito asignado basado en score: {score} (rango: {range})"
   - Metadata: { score, scoreRange, calculatedCredit, configVersion }

5. **Actualizar User:**
   - `currentScore` = score recibido
   - `scoreUpdatedAt` = ahora
   - Llamar `CreditService.updateUserCreditFields()`

6. **Retornar:**
   - Crédito asignado (número entero)

### Flujo 2: Asignación Manual

1. **Admin envía request** con:
   - `userId`
   - `amount` (crédito a asignar)
   - `reason` (opcional, motivo de asignación manual)

2. **Validaciones:**
   - Usuario debe existir
   - Amount debe ser > 0
   - Verificar límites máximos si están configurados

3. **Crear Transacción:**
   - Tipo: `CREDIT_GRANTED`
   - Source: `MANUAL`
   - Amount: crédito a asignar
   - Score: null
   - ScoreRange: null
   - BalanceBefore: crédito actual
   - BalanceAfter: crédito actual + nuevo crédito
   - Description: reason o "Asignación manual de crédito"
   - CreatedById: ID del admin que hace la asignación
   - Metadata: { reason, manualAssignment: true }

4. **Actualizar User:**
   - Llamar `CreditService.updateUserCreditFields()`
   - NO actualizar `currentScore` (solo se actualiza con score-based)

5. **Retornar:**
   - Crédito asignado (número entero)

## 📊 Estructura del Endpoint

### POST `/api/credit/assign-from-score`

**Request:**
```json
{
  "score": 850
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "creditAssigned": 7500,
    "userId": 123,
    "score": 850,
    "scoreRange": "800-899",
    "creditLimit": 7500,
    "creditAvailable": 7500,
    "creditUsed": 0
  }
}
```

### POST `/api/credit/assign-manual`

**Request:**
```json
{
  "userId": 123,
  "amount": 2000,
  "reason": "Aumento de crédito por buen historial de pagos"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "creditAssigned": 2000,
    "userId": 123,
    "creditLimit": 9500,
    "creditAvailable": 9500,
    "creditUsed": 0,
    "source": "MANUAL"
  }
}
```

## 🔍 Consultas y Reportes

### Historial de Asignaciones

**Query para obtener historial:**
```typescript
const transactions = await prisma.creditTransaction.findMany({
  where: {
    userId,
    type: CreditTransactionType.CREDIT_GRANTED,
  },
  orderBy: { createdAt: 'desc' },
  select: {
    id,
    type,
    source, // SCORE_BASED o MANUAL
    amount,
    score,
    scoreRange,
    description,
    createdAt,
    createdById,
    metadata,
  },
});
```

**Diferencia entre tipos:**
- `SCORE_BASED`: Tiene `score` y `scoreRange` no nulos
- `MANUAL`: Tiene `score` y `scoreRange` nulos, pero `createdById` no nulo

## 📝 Consideraciones Adicionales

### 1. Validación de Score
- Score debe ser entero entre 1-1000
- Validar que el tenant tenga configuración activa

### 2. Límites de Crédito
- Respetar `maxCreditLimit` de `CreditConfig` si existe
- Si la asignación excede el máximo, asignar hasta el máximo y registrar en metadata

### 3. Múltiples Asignaciones
- Un usuario puede recibir múltiples asignaciones
- Cada asignación crea una nueva transacción
- El crédito total es la suma de todas las asignaciones `CREDIT_GRANTED` menos `CREDIT_REDUCED`

### 4. Actualización de Score
- Si un usuario envía un nuevo score, se actualiza `currentScore`
- Se puede asignar crédito adicional si el nuevo score es mayor
- O reducir si el score es menor (usando `CREDIT_REDUCED`)

### 5. Auditoría
- Todas las transacciones quedan registradas con:
  - Quién la creó (createdById)
  - Cuándo (createdAt)
  - Por qué (description, metadata)
  - Cómo (source: SCORE_BASED o MANUAL)

## 🚀 Plan de Implementación

### Fase 1: Schema Changes
1. Agregar enum `CreditTransactionSource`
2. Agregar campos a `CreditTransaction` (source, score, scoreRange)
3. Crear modelo `CreditScoreConfig`
4. Agregar campos a `User` (currentScore, scoreUpdatedAt)
5. Crear migración

### Fase 2: Service Layer
1. Crear `CreditScoreService` con:
   - `calculateCreditFromScore(score, tenantId)`
   - `assignCreditFromScore(userId, score)`
   - `assignCreditManual(userId, amount, reason, createdById)`
   - `getScoreConfig(tenantId)`
   - `updateScoreConfig(tenantId, config)`

### Fase 3: Controller & Routes
1. Crear `CreditController` con:
   - `assignFromScore`
   - `assignManual`
   - `getHistory`
   - `getScoreConfig`
   - `updateScoreConfig`
2. Crear `credit.routes.ts`
3. Agregar validadores con Zod

### Fase 4: Testing
1. Tests unitarios para cálculo de crédito
2. Tests de integración para endpoints
3. Tests de edge cases (score fuera de rango, límites máximos, etc.)

## ✅ Checklist de Implementación

- [ ] Modificar schema Prisma
- [ ] Crear migración
- [ ] Actualizar `CreditService` si es necesario
- [ ] Crear `CreditScoreService`
- [ ] Crear `CreditController`
- [ ] Crear `credit.routes.ts`
- [ ] Crear validadores
- [ ] Agregar rutas al index principal
- [ ] Documentación Swagger
- [ ] Tests
- [ ] Actualizar tipos TypeScript si es necesario
