# Sistema de Puntos/Experiencia/Gemas - Diseño y Recomendaciones

## 📋 Resumen Ejecutivo

Este documento propone el diseño de un sistema de puntos (también llamado "gemas" o "experiencia") para recompensar acciones relacionadas con **pagos** de los usuarios. El sistema otorga puntos por:

- **Pago anticipado**: Pagar antes de la fecha programada
- **Pago puntual**: Pagar exactamente el día programado
- **Mayor pago inicial**: Seleccionar plan con mayor pago inicial
- **Compra completada**: Terminar de pagar completamente una compra

Similar al sistema de crédito existente pero enfocado en recompensar buen comportamiento de pago.

## 🎯 Objetivos del Sistema

1. **Incentivar Pagos Puntuales**: Recompensar usuarios que pagan a tiempo o antes
2. **Promover Planes con Mayor Inicial**: Incentivar selección de planes con mayor pago inicial
3. **Fomentar Completar Compras**: Recompensar usuarios que completan todas sus cuotas
4. **Recompensar Selección de Planes**: Otorgar puntos al seleccionar tipos de financiamiento específicos
5. **Flexibilidad**: Sistema configurable globalmente
6. **Escalabilidad**: Diseño que soporte millones de transacciones

## 🏗️ Arquitectura Propuesta

### 1. Modelos de Base de Datos

#### 1.1. User Model (Modificaciones)

```prisma
model User {
  // ... campos existentes ...

  // Points/Experience fields (denormalized for quick access)
  totalPoints        Int       @default(0) // Total puntos acumulados (histórico)
  currentPoints      Int       @default(0) // Puntos disponibles actuales
  experienceLevel    Int       @default(1) // Nivel actual del usuario
  experiencePoints   Int       @default(0) // Puntos de experiencia (puede ser diferente de puntos canjeables)
  lastPointsEarnedAt DateTime? // Última vez que ganó puntos

  // Relations
  pointTransactions PointTransaction[]
  pointRewards      PointReward[]
  userAchievements  UserAchievement[]

  @@index([currentPoints])
  @@index([experienceLevel])
}
```

#### 1.2. PointTransaction Model

```prisma
model PointTransaction {
  id     Int  @id @default(autoincrement())
  userId Int
  user   User @relation(fields: [userId], references: [id], onDelete: Cascade)

  // Transaction details
  type          PointTransactionType
  points        Int // Positive for earning, negative for spending
  balanceBefore Int // Points balance before transaction
  balanceAfter  Int // Points balance after transaction

  // Source information
  source        PointSource @default(SYSTEM)
  actionType    String? // e.g., "PAYMENT_EARLY", "PAYMENT_ON_TIME", "HIGH_INITIAL_PAYMENT", "PURCHASE_COMPLETED"

  // Related entities
  purchaseId    Int?
  purchase      Purchase? @relation(fields: [purchaseId], references: [id], onDelete: SetNull)

  paymentId     Int?
  payment       Payment? @relation(fields: [paymentId], references: [id], onDelete: SetNull)

  rewardId      Int? // If points were spent on a reward
  reward        PointReward? @relation(fields: [rewardId], references: [id], onDelete: SetNull)

  // Description and metadata
  description   String?
  reference     String? // External reference
  metadata      Json? // Additional transaction data

  // Note: No tenant-specific logic - system is global

  // Created by
  createdById   Int? // Admin who created this (if manual)

  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  @@index([userId])
  @@index([type])
  @@index([source])
  @@index([actionType])
  @@index([purchaseId])
  @@index([paymentId])
  @@index([createdAt])
}
```

#### 1.3. PointConfig Model

```prisma
model PointConfig {
  id     Int   @id @default(autoincrement())
  tenantId Int @unique // Legacy field, but system is now global
  tenant Tenant? @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  // System enabled
  isEnabled Boolean @default(true)

  // Point rules (JSON configurable)
  rules Json? // {
  //   "PAYMENT_EARLY": { "points": 100 }, // Pago antes de la fecha
  //   "PAYMENT_ON_TIME": { "points": 50 }, // Pago el día exacto
  //   "HIGH_INITIAL_PAYMENT": { "points": 200 }, // Plan con mayor pago inicial
  //   "PURCHASE_COMPLETED": { "points": 300 } // Compra completamente pagada
  // }

  // Experience/Level system
  experienceEnabled Boolean @default(true)
  experienceMultiplier Decimal @default(1.0) // Multiplicador para puntos de experiencia

  // Expiration
  pointsExpireAfterDays Int? // null = no expiration

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

**Nota**: El sistema de puntos es **global**, no por tenant. La configuración se obtiene de la primera `PointConfig` encontrada en la base de datos, o se usan valores por defecto si no existe ninguna.

#### 1.4. FinancingType Model (Modificación)

```prisma
model FinancingType {
  // ... campos existentes ...

  points              Int? @default(0) // Puntos otorgados al seleccionar este tipo de financiamiento

  // ... resto de campos ...
}
```

#### 1.5. PointReward Model (Recompensas Canjeables)

```prisma
model PointReward {
  id          Int   @id @default(autoincrement())
  tenantId    Int? // Legacy field, but system is now global
  tenant      Tenant? @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  name        String
  description String?
  pointsCost  Int // Puntos necesarios para canjear

  // Reward type
  type        RewardType // DISCOUNT, CREDIT, PRODUCT, CASHBACK, CUSTOM

  // Reward value
  value       Decimal? // Valor del descuento/crédito/etc
  valueType   String? // "PERCENTAGE" | "FIXED_AMOUNT"

  // Availability
  isActive    Boolean @default(true)
  stock       Int? // null = unlimited
  stockUsed   Int @default(0)

  // Validity
  validFrom   DateTime?
  validUntil  DateTime?

  // Metadata
  imageUrl    String?
  terms       String?
  metadata    Json?

  // Relations
  redemptions PointTransaction[]

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([tenantId])
  @@index([isActive])
  @@index([pointsCost])
}
```

#### 1.6. UserAchievement Model (Logros/Badges)

```prisma
model UserAchievement {
  id          Int   @id @default(autoincrement())
  userId      Int
  user        User  @relation(fields: [userId], references: [id], onDelete: Cascade)

  achievementType String // e.g., "FIRST_PURCHASE", "PAYMENT_STREAK_30", "LOYAL_CUSTOMER"
  title       String
  description String?
  iconUrl     String?
  pointsEarned Int @default(0)

  // Progress tracking
  progress    Int @default(0) // 0-100
  isCompleted Boolean @default(false)
  completedAt DateTime?

  // Metadata
  metadata    Json?

  tenantId    Int? // Legacy field, but system is now global
  tenant      Tenant? @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@unique([userId, achievementType])
  @@index([userId])
  @@index([isCompleted])
  @@index([achievementType])
}
```

#### 1.7. Enums Necesarios

```prisma
enum PointTransactionType {
  POINTS_EARNED    // Puntos ganados
  POINTS_SPENT     // Puntos gastados
  POINTS_EXPIRED   // Puntos expirados
  POINTS_ADJUSTED  // Ajuste manual
  POINTS_REFUNDED  // Reembolso de puntos
}

enum PointSource {
  SYSTEM          // Sistema automático
  MANUAL          // Asignación manual por admin
  ACHIEVEMENT     // Por logro completado
  REWARD          // Por canje de recompensa
}

enum RewardType {
  DISCOUNT        // Descuento en compra
  CREDIT          // Crédito adicional
  PRODUCT         // Producto gratis
  CASHBACK        // Reembolso en efectivo
  CUSTOM          // Recompensa personalizada
}
```

### 2. Acciones que Otorgan Puntos (Definidas)

| Acción                     | Puntos Sugeridos | Frecuencia | Descripción                                                              | Configuración                            |
| -------------------------- | ---------------- | ---------- | ------------------------------------------------------------------------ | ---------------------------------------- |
| **Pago Anticipado**        | 100              | Por pago   | Pago realizado antes de la fecha programada                              | `PointConfig.rules.PAYMENT_EARLY`        |
| **Pago Puntual**           | 50               | Por pago   | Pago completado exactamente el día programado                            | `PointConfig.rules.PAYMENT_ON_TIME`      |
| **Pago con Mayor Inicial** | 200              | Por compra | Seleccionar plan de financiamiento con mayor pago inicial                | `PointConfig.rules.HIGH_INITIAL_PAYMENT` |
| **Compra Completada**      | 300              | Por compra | Terminar de pagar completamente una compra (todos los pagos completados) | `PointConfig.rules.PURCHASE_COMPLETED`   |
| **Selección de Plan**      | Variable         | Por compra | Seleccionar un tipo de financiamiento con puntos configurados            | `FinancingType.points` (campo en BD)     |

**Nota**: Los puntos por "Selección de Plan" se configuran directamente en el campo `points` del `FinancingType` en la base de datos. Si un `FinancingType` tiene `points > 0`, se otorgan automáticamente al crear una compra con ese tipo de financiamiento.

### 3. Sistema de Niveles/Experiencia

```typescript
// Niveles basados en puntos de experiencia
const LEVELS = [
  { level: 1, expRequired: 0, title: "Novato" },
  { level: 2, expRequired: 500, title: "Principiante" },
  { level: 3, expRequired: 1500, title: "Aprendiz" },
  { level: 4, expRequired: 3000, title: "Experto" },
  { level: 5, expRequired: 5000, title: "Maestro" },
  { level: 6, expRequired: 8000, title: "Leyenda" },
  // ... más niveles
];

// Beneficios por nivel (ejemplo)
const LEVEL_BENEFITS = {
  1: { discount: 0, priority: false },
  2: { discount: 2, priority: false },
  3: { discount: 5, priority: true },
  4: { discount: 7, priority: true },
  5: { discount: 10, priority: true },
  6: { discount: 15, priority: true },
};
```

## 🔌 Endpoints Propuestos

### 3.1. Endpoints Públicos (Usuario Autenticado)

#### `GET /api/points/me`

Obtener información de puntos del usuario autenticado

```json
{
  "success": true,
  "data": {
    "totalPoints": 2500,
    "currentPoints": 1800,
    "experienceLevel": 3,
    "experiencePoints": 3200,
    "nextLevelExp": 5000,
    "expToNextLevel": 1800,
    "levelProgress": 64, // porcentaje
    "lastPointsEarnedAt": "2024-01-15T10:30:00Z"
  }
}
```

#### `GET /api/points/transactions`

Historial de transacciones de puntos

```json
{
  "success": true,
  "data": [
    {
      "id": 123,
      "type": "POINTS_EARNED",
      "points": 100,
      "description": "Compra completada",
      "actionType": "PURCHASE_COMPLETED",
      "purchase": { "id": 456, "totalAmount": 2000 },
      "balanceAfter": 1800,
      "createdAt": "2024-01-15T10:30:00Z"
    }
  ],
  "pagination": { "total": 50, "page": 1, "limit": 20 }
}
```

#### `GET /api/points/leaderboard`

Ranking de usuarios por puntos

```json
{
  "success": true,
  "data": {
    "myRank": 15,
    "myPoints": 2500,
    "leaderboard": [
      { "rank": 1, "userId": 10, "name": "Juan", "points": 5000, "level": 5 },
      { "rank": 2, "userId": 20, "name": "María", "points": 4500, "level": 4 }
    ]
  }
}
```

#### `GET /api/points/rewards`

Lista de recompensas disponibles

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Descuento 10%",
      "description": "10% de descuento en tu próxima compra",
      "pointsCost": 500,
      "type": "DISCOUNT",
      "value": 10,
      "valueType": "PERCENTAGE",
      "stock": 100,
      "stockUsed": 45
    }
  ]
}
```

#### `POST /api/points/redeem/:rewardId`

Canjear recompensa

```json
// Request
{
  "purchaseId": 123 // opcional, si es descuento en compra
}

// Response
{
  "success": true,
  "data": {
    "transactionId": 789,
    "pointsSpent": 500,
    "newBalance": 1300,
    "reward": { /* reward details */ }
  }
}
```

#### `GET /api/points/achievements`

Logros del usuario

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "achievementType": "FIRST_PURCHASE",
      "title": "Primera Compra",
      "description": "Realiza tu primera compra",
      "isCompleted": true,
      "completedAt": "2024-01-10T08:00:00Z",
      "pointsEarned": 500
    },
    {
      "id": 2,
      "achievementType": "PAYMENT_STREAK_30",
      "title": "Racha de 30 días",
      "description": "30 pagos consecutivos a tiempo",
      "isCompleted": false,
      "progress": 25,
      "pointsEarned": 0
    }
  ]
}
```

### 3.2. Endpoints Admin

#### `POST /api/points/award`

Otorgar puntos manualmente (admin)

```json
// Request
{
  "userId": 123,
  "points": 500,
  "reason": "Bono por buen comportamiento",
  "actionType": "MANUAL_BONUS"
}

// Response
{
  "success": true,
  "data": {
    "transactionId": 456,
    "pointsAwarded": 500,
    "newBalance": 2300
  }
}
```

#### `GET /api/points/config`

Obtener configuración de puntos (admin)

```json
{
  "success": true,
  "data": {
    "isEnabled": true,
    "rules": {
      "PURCHASE_COMPLETED": { "points": 100, "maxPerDay": 500 },
      "PAYMENT_ON_TIME": { "points": 50 }
    },
    "experienceEnabled": true,
    "pointsExpireAfterDays": null
  }
}
```

#### `PUT /api/points/config`

Actualizar configuración (admin)

```json
// Request
{
  "isEnabled": true,
  "rules": {
    "PURCHASE_COMPLETED": { "points": 150, "maxPerDay": 750 }
  },
  "experienceEnabled": true
}
```

#### `GET /api/points/users/:userId`

Obtener puntos de un usuario específico (admin)

```json
{
  "success": true,
  "data": {
    "userId": 123,
    "totalPoints": 2500,
    "currentPoints": 1800,
    "experienceLevel": 3,
    "transactions": [
      /* ... */
    ]
  }
}
```

## 🔄 Integración con Sistema Existente

### 4.1. Puntos de Integración

#### 1. PaymentService.registerPayment

**Lógica de Pago Anticipado y Puntual:**

```typescript
// Cuando pago se marca como COMPLETED
const paymentDate = payment.paymentDate; // Fecha programada
const paidAt = new Date(); // Fecha actual de pago

// Normalizar fechas a solo día (sin hora)
const paymentDay = new Date(
  paymentDate.getFullYear(),
  paymentDate.getMonth(),
  paymentDate.getDate()
);
const paidDay = new Date(
  paidAt.getFullYear(),
  paidAt.getMonth(),
  paidAt.getDate()
);

if (paidDay < paymentDay) {
  // Pago ANTICIPADO (antes de la fecha)
  await PointsService.awardPoints(userId, "PAYMENT_EARLY", {
    paymentId: payment.id,
    paymentDate: paymentDate,
    paidAt: paidAt,
    daysEarly: Math.floor((paymentDay - paidDay) / (1000 * 60 * 60 * 24)),
  });
} else if (paidDay.getTime() === paymentDay.getTime()) {
  // Pago PUNTUAL (exactamente el día)
  await PointsService.awardPoints(userId, "PAYMENT_ON_TIME", {
    paymentId: payment.id,
    paymentDate: paymentDate,
    paidAt: paidAt,
  });
}
// Si es después de la fecha, no otorga puntos
```

#### 2. PurchaseService.createPurchase

**Lógica de Puntos por Selección de Plan:**

```typescript
// Cuando se crea una compra con un financingType
const purchase = await PurchaseRepository.createPurchase({
  userId,
  financingTypeId: financingTypeId || undefined,
  // ... otros campos
});

// Otorgar puntos si el financing type tiene puntos configurados
if (financingTypeId) {
  await PointsService.awardPointsForFinancingType(purchase.id);
  // Este método verifica si FinancingType.points > 0 y otorga los puntos
}
```

**Lógica de Mayor Pago Inicial (Opcional - no implementado actualmente):**

```typescript
// Si se desea implementar en el futuro:
const selectedFinancing =
  await FinancingRepository.getFinancingById(financingTypeId);
const allFinancings =
  await FinancingRepository.getFinancingsByProduct(productId);

// Encontrar el mayor initialPayment entre todos los planes
const maxInitialPayment = Math.max(
  ...allFinancings.map((f) => f.initialPayment.toNumber())
);

if (selectedFinancing.initialPayment.toNumber() === maxInitialPayment) {
  // Es el plan con mayor pago inicial
  await PointsService.awardPoints(userId, "HIGH_INITIAL_PAYMENT", {
    purchaseId: purchase.id,
    financingTypeId: financingTypeId,
    initialPayment: selectedFinancing.initialPayment.toNumber(),
    maxInitialPayment: maxInitialPayment,
  });
}
```

#### 3. PurchaseService.updatePurchase

**Lógica de Compra Completada:**

```typescript
// Cuando status cambia a COMPLETED
if (data.status === PurchaseStatus.COMPLETED) {
  const purchase = await PurchaseRepository.getPurchaseById(id);

  // Verificar que todos los pagos están COMPLETED
  const allPaymentsCompleted = purchase.payments.every(
    (p: Payment) => p.status === PaymentStatus.COMPLETED
  );

  if (allPaymentsCompleted) {
    // Verificar que no se hayan otorgado puntos ya por esta compra
    const existingTransaction = await prisma.pointTransaction.findFirst({
      where: {
        userId: purchase.userId,
        purchaseId: purchase.id,
        actionType: "PURCHASE_COMPLETED",
      },
    });

    if (!existingTransaction) {
      await PointsService.awardPoints(purchase.userId, "PURCHASE_COMPLETED", {
        purchaseId: purchase.id,
        totalAmount: purchase.totalAmount.toNumber(),
        paymentsCount: purchase.payments.length,
      });
    }
  }
}
```

### 4.2. Servicio de Puntos

```typescript
// src/modules/points/points.service.ts
export class PointsService {
  // Obtener configuración global de puntos
  static async getPointConfig(): Promise<PointConfig>;

  // Otorgar puntos por acción
  static async awardPoints(
    userId: number,
    actionType: string,
    metadata?: any,
    tx?: Prisma.TransactionClient
  ): Promise<PointTransaction>;

  // Otorgar puntos por pago (detecta anticipado/puntual)
  static async awardPointsForPayment(
    paymentId: number,
    tx?: Prisma.TransactionClient
  ): Promise<PointTransaction>;

  // Otorgar puntos cuando se completa una compra
  static async awardPointsForPurchaseCompletion(
    purchaseId: number,
    tx?: Prisma.TransactionClient
  ): Promise<PointTransaction>;

  // Otorgar puntos por seleccionar financing type
  static async awardPointsForFinancingType(
    purchaseId: number,
    tx?: Prisma.TransactionClient
  ): Promise<PointTransaction>;

  // Canjear recompensa
  static async redeemReward(
    userId: number,
    rewardId: number,
    purchaseId?: number
  ): Promise<PointTransaction>;

  // Calcular nivel basado en experiencia
  private static calculateLevel(experiencePoints: number): number;

  // Obtener información de puntos del usuario
  static async getUserPoints(userId: number): Promise<UserPointsInfo>;

  // Verificar y otorgar logros
  static async checkAndAwardAchievements(userId: number): Promise<void>;

  // Actualizar campos denormalizados en User
  static async updateUserPointsFields(
    userId: number,
    tx?: Prisma.TransactionClient
  ): Promise<void>;
}
```

## 📊 Consideraciones de Diseño

### 5.1. Performance

- **Denormalización**: Campos `currentPoints`, `totalPoints`, `experienceLevel` en `User` para acceso rápido
- **Índices**: Índices en `userId`, `type`, `createdAt` en `PointTransaction`
- **Caching**: Cachear configuración global de puntos (Redis) - solo una configuración global

### 5.2. Escalabilidad

- **Transacciones**: Usar Prisma transactions para operaciones atómicas
- **Idempotencia**: Verificar duplicados antes de otorgar puntos (evitar doble conteo)
- **Límites diarios**: Implementar límites por acción para evitar abusos

### 5.3. Flexibilidad

- **Configuración Global**: Sistema de puntos global, no por tenant
- **Reglas JSON**: Almacenar reglas en JSON para fácil modificación sin migraciones
- **Puntos por Financing Type**: Cada tipo de financiamiento puede tener puntos específicos configurados en `FinancingType.points`
- **Metadata**: Campo `metadata` JSON para información adicional

### 5.4. Seguridad

- **Validación**: Validar que usuario tiene suficientes puntos antes de canjear
- **Rate Limiting**: Limitar otorgamiento de puntos por acción/día
- **Auditoría**: Registrar todas las transacciones con `createdById` para trazabilidad

## 🚀 Plan de Implementación

### Fase 1: Base (Sprint 1-2)

1. Crear modelos en Prisma
2. Migración de base de datos
3. Servicio básico de puntos
4. Endpoint `/api/points/me`
5. Integración: Pago anticipado y puntual

### Fase 2: Transacciones (Sprint 3)

1. Endpoint `/api/points/transactions`
2. Historial completo
3. Integración: Mayor pago inicial, Compra completada

### Fase 3: Recompensas (Sprint 4)

1. Modelo `PointReward`
2. Endpoints de recompensas
3. Sistema de canje

### Fase 4: Niveles y Logros (Sprint 5)

1. Sistema de niveles
2. Sistema de logros
3. Leaderboard

### Fase 5: Admin y Configuración (Sprint 6)

1. Panel admin para configuración
2. Endpoints admin
3. Reportes y analytics

## 📝 Notas Adicionales

1. **Compatibilidad**: Similar estructura al sistema de crédito existente para consistencia
2. **Sistema Global**: El sistema de puntos es global, no por tenant. La configuración se obtiene de la primera `PointConfig` encontrada o se usan valores por defecto
3. **Puntos por Financing Type**: Los puntos se pueden configurar directamente en el campo `points` de `FinancingType`. Si `points > 0`, se otorgan automáticamente al crear una compra con ese tipo de financiamiento
4. **Extensibilidad**: Fácil agregar nuevos tipos de acciones y recompensas
5. **Testing**: Unit tests para lógica de puntos, integration tests para endpoints
6. **Documentación**: Swagger/OpenAPI para todos los endpoints

## 🔄 Integraciones Implementadas

### 1. PaymentValidatorWebhook (purchase.controller.ts)

Cuando se completa un pago a través del webhook de MegaSoft:

```typescript
// Después de marcar payment como COMPLETED
await PointsService.awardPointsForPayment(payment.id, tx);
// Detecta automáticamente si fue anticipado o puntual
```

Cuando se completa una compra (todos los pagos completados):

```typescript
// Después de marcar purchase como COMPLETED
await PointsService.awardPointsForPurchaseCompletion(purchaseId, tx);
```

### 2. PurchaseService.createPurchase

Cuando se crea una compra con un financing type:

```typescript
// Después de crear la compra
if (financingTypeId) {
  await PointsService.awardPointsForFinancingType(purchase.id);
  // Otorga puntos si FinancingType.points > 0
}
```

### 3. PaymentService.registerPayment

Cuando se registra un pago manualmente:

```typescript
// Ya implementado - otorga puntos por pago anticipado/puntual
await PointsService.awardPoints(userId, "PAYMENT_EARLY", {...});
```

## ❓ Preguntas para Decidir

1. **¿Puntos expiran?** Si sí, ¿después de cuánto tiempo?
2. **¿Puntos transferibles?** ¿Pueden los usuarios transferir puntos entre sí?
3. **¿Límite máximo de puntos?** ¿Hay un tope de puntos que un usuario puede tener?
4. **¿Puntos negativos?** ¿Se pueden tener puntos negativos por penalizaciones?
5. **¿Recompensas automáticas?** ¿Algunas recompensas se aplican automáticamente al alcanzar cierto nivel?
6. **¿Puntos por pago anticipado vs puntual?** ¿Un pago puede otorgar ambos tipos de puntos o solo uno?
   - Sugerencia: Solo uno (prioridad: anticipado > puntual)

---

**¿Te parece bien este diseño? ¿Quieres que modifique algo antes de implementarlo?**
