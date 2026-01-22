# API de Simulación de Compra

## Descripción

Este endpoint permite obtener una simulación del plan de pago de una compra específica. Calcula automáticamente los detalles del financiamiento basándose en:

- El monto total de la compra
- El pago inicial configurado
- La cantidad de cuotas del plan de financiamiento
- El crédito disponible del usuario

## Endpoint

```
GET /purchases/:purchaseId/simulation
```

## Autenticación

**Requerida:** Sí

El endpoint requiere un token de autenticación válido en el header:

```
Authorization: Bearer <token>
```

## Parámetros

### Path Parameters

| Parámetro    | Tipo     | Requerido | Descripción               |
| ------------ | -------- | --------- | ------------------------- |
| `purchaseId` | `number` | Sí        | ID de la compra a simular |

## Respuesta Exitosa

### Status Code: `200 OK`

### Response Body

```typescript
{
  payToday: number; // Pago inicial redondeado a 2 decimales
  installmentsCount: number; // Cantidad de cuotas del plan
  estimatedInstallment: number; // Cuota estimada redondeada a 2 decimales
  financedAmount: number; // Monto financiado (total - inicial)
  oldCreditBalance: number; // Balance de crédito disponible antes del financiamiento
  newCreditBalance: number; // Nuevo balance de crédito disponible después del financiamiento
}
```

### Ejemplo de Respuesta

```json
{
  "payToday": 150.0,
  "installmentsCount": 12,
  "estimatedInstallment": 125.5,
  "financedAmount": 1506.0,
  "oldCreditBalance": 5000.0,
  "newCreditBalance": 3494.0
}
```

## Errores

### 400 Bad Request

#### Compra no encontrada

```json
{
  "message": "Purchase not found"
}
```

#### ID de compra inválido

```json
{
  "message": "Invalid purchase ID"
}
```

#### No se puede determinar cuotas

```json
{
  "message": "No se puede determinar la cantidad de cuotas para esta compra"
}
```

#### La inicial excede el precio total

```json
{
  "message": "La inicial no puede ser mayor al precio total"
}
```

#### Crédito insuficiente

```json
{
  "message": "Crédito insuficiente para este plan"
}
```

#### Cantidad de cuotas inválida

```json
{
  "message": "La cantidad de cuotas debe ser un entero mayor a 0"
}
```

### 401 Unauthorized

```json
{
  "message": "Unauthorized"
}
```

## Ejemplos de Uso

### JavaScript/TypeScript (Fetch API)

```typescript
async function simulatePurchase(purchaseId: number, token: string) {
  try {
    const response = await fetch(
      `${API_BASE_URL}/purchases/${purchaseId}/simulation`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message);
    }

    const simulation = await response.json();
    return simulation;
  } catch (error) {
    console.error("Error simulating purchase:", error);
    throw error;
  }
}

// Uso
const simulation = await simulatePurchase(123, userToken);
console.log(`Pago inicial: $${simulation.payToday}`);
console.log(`Cuotas: ${simulation.installmentsCount}`);
console.log(`Cuota estimada: $${simulation.estimatedInstallment}`);
```

### React Native (Axios)

```typescript
import axios from "axios";

interface PurchaseSimulation {
  payToday: number;
  installmentsCount: number;
  estimatedInstallment: number;
  financedAmount: number;
  newCreditBalance: number;
}

const simulatePurchase = async (
  purchaseId: number,
  token: string
): Promise<PurchaseSimulation> => {
  try {
    const response = await axios.get<PurchaseSimulation>(
      `${API_BASE_URL}/purchases/${purchaseId}/simulation`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return response.data;
  } catch (error: any) {
    if (error.response) {
      throw new Error(error.response.data.message);
    }
    throw error;
  }
};
```

### React Hook Example

```typescript
import { useState, useEffect } from "react";

interface UsePurchaseSimulationResult {
  simulation: PurchaseSimulation | null;
  loading: boolean;
  error: string | null;
}

const usePurchaseSimulation = (
  purchaseId: number | null,
  token: string | null
): UsePurchaseSimulationResult => {
  const [simulation, setSimulation] = useState<PurchaseSimulation | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!purchaseId || !token) {
      return;
    }

    const fetchSimulation = async () => {
      setLoading(true);
      setError(null);

      try {
        const result = await simulatePurchase(purchaseId, token);
        setSimulation(result);
      } catch (err: any) {
        setError(err.message || "Error al obtener la simulación");
      } finally {
        setLoading(false);
      }
    };

    fetchSimulation();
  }, [purchaseId, token]);

  return { simulation, loading, error };
};
```

## Lógica de Cálculo

El endpoint calcula la simulación de la siguiente manera:

1. **Monto Financiado**: `totalPrice - initialPayment`
2. **Cuota Estimada**: `financedAmount / installmentsCount` (redondeado a 2 decimales)
3. **Balance de Crédito Anterior**: `creditAvailable` (redondeado a 2 decimales)
4. **Nuevo Balance de Crédito**: `creditAvailable - financedAmount` (redondeado a 2 decimales)

### Validaciones

- La cantidad de cuotas debe ser un entero mayor a 0
- El pago inicial no puede ser mayor al precio total
- El monto financiado no puede exceder el crédito disponible del usuario
- La compra debe tener un plan de financiamiento configurado (financingType) o pagos existentes

## Notas Importantes

1. **Redondeo**: Todos los valores monetarios se redondean a 2 decimales
2. **Crédito Disponible**: Se calcula en tiempo real basándose en las transacciones de crédito del usuario
3. **Cuotas**: Se obtienen del `financingType.paymentCount` si está disponible, o se calculan contando los pagos no iniciales
4. **Pago Inicial**: Si no está configurado en la compra, se asume 0

## Integración con Frontend

### Casos de Uso Recomendados

1. **Pantalla de Detalles de Compra**: Mostrar simulación antes de confirmar
2. **Selector de Plan de Financiamiento**: Actualizar simulación al cambiar planes
3. **Validación de Crédito**: Verificar si el usuario tiene crédito suficiente antes de proceder
4. **Resumen de Compra**: Mostrar desglose de pagos en el checkout

### Manejo de Errores Recomendado

```typescript
try {
  const simulation = await simulatePurchase(purchaseId, token);
  // Mostrar simulación al usuario
} catch (error: any) {
  if (error.message.includes("Crédito insuficiente")) {
    // Mostrar mensaje específico y opciones alternativas
    showInsufficientCreditError();
  } else if (error.message.includes("No se puede determinar")) {
    // La compra no tiene plan de financiamiento configurado
    showMissingFinancingPlanError();
  } else {
    // Error genérico
    showGenericError(error.message);
  }
}
```

## Changelog

- **2024-12-XX**: Endpoint creado para simulación de planes de pago de compras
