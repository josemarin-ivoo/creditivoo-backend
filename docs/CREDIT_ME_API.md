# API de Información de Crédito del Usuario

## Descripción

Este endpoint permite obtener información completa sobre el crédito del usuario autenticado. Retorna todos los datos relacionados con crédito, incluyendo límites, uso, saldo pendiente y estado de pagos.

Similar al endpoint `/auth/me` pero enfocado exclusivamente en información de crédito.

## Endpoint

```
GET /api/credit/me
```

## Autenticación

**Requerida:** Sí

El endpoint requiere un token de autenticación válido en el header:

```
Authorization: Bearer <token>
```

## Respuesta Exitosa

### Status Code: `200 OK`

### Response Body

```typescript
{
  success: boolean;
  data: {
    // Credit basics
    hasActiveCredit: boolean; // Si el usuario tiene crédito activo
    creditLimit: number; // Límite total de crédito asignado
    creditUsed: number; // Cantidad de crédito actualmente usado
    creditAvailable: number; // Crédito disponible (limit - used)
    creditStatus: string | null; // Estado del crédito (ACTIVE, SUSPENDED, EXPIRED, CANCELLED, PENDING_APPROVAL)
    lastCreditTransactionAt: string | null; // Última vez que ocurrió una transacción de crédito (ISO date)

    // Payment information
    outstandingBalance: number; // Saldo pendiente total (suma de todos los pagos no completados)
    hasPassDuePayments: boolean; // Si tiene pagos vencidos (PASS_DUE)
    pendingPayment: Payment | null; // Primer pago pendiente encontrado
    overduePayment: Payment | null; // Primer pago vencido encontrado
    nextPayment: Payment | null; // Próximo pago (el más cercano por fecha que no esté completado)
    nextPaymentDate: string | null; // Fecha del próximo pago en formato ISO 8601
  }
}
```

### Ejemplo de Respuesta

```json
{
  "success": true,
  "data": {
    "hasActiveCredit": true,
    "creditLimit": 5000.0,
    "creditUsed": 1506.0,
    "creditAvailable": 3494.0,
    "creditStatus": "ACTIVE",
    "lastCreditTransactionAt": "2024-01-15T10:30:00.000Z",
    "outstandingBalance": 1506.5,
    "hasPassDuePayments": true,
    "pendingPayment": {
      "id": 123,
      "amount": 125.5,
      "status": "PENDING",
      "paymentDate": "2024-02-01T00:00:00.000Z",
      "purchaseId": 45
    },
    "overduePayment": {
      "id": 124,
      "amount": 200.0,
      "status": "PASS_DUE",
      "paymentDate": "2024-01-10T00:00:00.000Z",
      "purchaseId": 46
    },
    "nextPayment": {
      "id": 125,
      "amount": 125.5,
      "status": "SCHEDULED",
      "paymentDate": "2024-02-15T00:00:00.000Z",
      "purchaseId": 45,
      "purchase": {
        "id": 45,
        "totalAmount": 2000.0,
        "status": "IN_PROGRESS"
      }
    },
    "nextPaymentDate": "2024-02-15T00:00:00.000Z"
  }
}
```

## Errores

### 401 Unauthorized

```json
{
  "error": "User not authenticated"
}
```

### 500 Internal Server Error

```json
{
  "success": false,
  "error": "Error retrieving credit information"
}
```

## Ejemplos de Uso

### JavaScript/TypeScript (Fetch API)

```typescript
interface CreditInfo {
  hasActiveCredit: boolean;
  creditLimit: number;
  creditUsed: number;
  creditAvailable: number;
  creditStatus: string | null;
  lastCreditTransactionAt: string | null;
  outstandingBalance: number;
  hasPassDuePayments: boolean;
  pendingPayment: any | null;
  overduePayment: any | null;
}

async function getCreditInfo(token: string): Promise<CreditInfo> {
  try {
    const response = await fetch(`${API_BASE_URL}/credit/me`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Error retrieving credit information");
    }

    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error("Error getting credit info:", error);
    throw error;
  }
}

// Uso
const creditInfo = await getCreditInfo(userToken);
console.log(`Crédito disponible: $${creditInfo.creditAvailable}`);
console.log(`Deuda pendiente: $${creditInfo.outstandingBalance}`);
console.log(`Tiene pagos vencidos: ${creditInfo.hasPassDuePayments}`);
```

### React Native (Axios)

```typescript
import axios from "axios";

interface CreditInfoResponse {
  success: boolean;
  data: {
    hasActiveCredit: boolean;
    creditLimit: number;
    creditUsed: number;
    creditAvailable: number;
    creditStatus: string | null;
    lastCreditTransactionAt: string | null;
    outstandingBalance: number;
    hasPassDuePayments: boolean;
    pendingPayment: any | null;
    overduePayment: any | null;
  };
}

const getCreditInfo = async (
  token: string
): Promise<CreditInfoResponse["data"]> => {
  try {
    const response = await axios.get<CreditInfoResponse>(
      `${API_BASE_URL}/credit/me`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return response.data.data;
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data.error || "Error retrieving credit information"
      );
    }
    throw error;
  }
};
```

### React Hook Example

```typescript
import { useState, useEffect } from "react";

interface UseCreditInfoResult {
  creditInfo: CreditInfo | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

const useCreditInfo = (token: string | null): UseCreditInfoResult => {
  const [creditInfo, setCreditInfo] = useState<CreditInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCreditInfo = async () => {
    if (!token) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await getCreditInfo(token);
      setCreditInfo(result);
    } catch (err: any) {
      setError(err.message || "Error al obtener información de crédito");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCreditInfo();
  }, [token]);

  return {
    creditInfo,
    loading,
    error,
    refetch: fetchCreditInfo,
  };
};
```

## Campos Explicados

### Credit Basics

- **hasActiveCredit**: `true` si el usuario tiene crédito activo (status ACTIVE y crédito disponible > 0)
- **creditLimit**: Límite total de crédito asignado al usuario
- **creditUsed**: Cantidad de crédito que el usuario está usando actualmente
- **creditAvailable**: Crédito disponible para usar (limit - used)
- **creditStatus**: Estado actual del crédito:
  - `ACTIVE`: Crédito activo y disponible
  - `SUSPENDED`: Crédito suspendido
  - `EXPIRED`: Crédito expirado
  - `CANCELLED`: Crédito cancelado
  - `PENDING_APPROVAL`: Crédito pendiente de aprobación
  - `null`: Sin estado definido
- **lastCreditTransactionAt**: Fecha y hora de la última transacción de crédito (ISO 8601)

### Payment Information

- **outstandingBalance**: Suma total de todos los pagos que no están completados (PENDING, SCHEDULED, PENDING_CONFIRMATION, PASS_DUE)
- **hasPassDuePayments**: `true` si el usuario tiene al menos un pago con estado `PASS_DUE`
- **pendingPayment**: Primer pago con estado `PENDING` encontrado, o `null` si no hay pagos pendientes
- **overduePayment**: Primer pago con estado `PASS_DUE` encontrado, o `null` si no hay pagos vencidos
- **nextPayment**: Próximo pago del usuario (el pago con la fecha más cercana que no esté completado). Incluye información de la compra asociada. `null` si no hay pagos pendientes
- **nextPaymentDate**: Fecha del próximo pago en formato ISO 8601 (UTC). `null` si no hay próximo pago. Útil para mostrar "Próximo pago: 15 de Febrero"

## Comparación con Otros Endpoints

| Endpoint              | Información Retornada                                                         |
| --------------------- | ----------------------------------------------------------------------------- |
| `/api/auth/me`        | Información completa del usuario (perfil, crédito, compras, pagos, etc.)      |
| `/api/credit/summary` | Resumen básico de crédito (limit, used, available, status)                    |
| `/api/credit/me`      | **Información completa de crédito** (incluye outstandingBalance, pagos, etc.) |

## Casos de Uso Recomendados

1. **Pantalla de Crédito**: Mostrar información completa de crédito del usuario
2. **Dashboard Financiero**: Mostrar resumen de deuda y crédito disponible
3. **Validación de Crédito**: Verificar crédito disponible antes de realizar compras
4. **Alertas de Pagos**: Mostrar alertas si hay pagos vencidos
5. **Historial de Crédito**: Complementar con historial de transacciones

## Ejemplo de UI

```typescript
function CreditInfoCard({ creditInfo }: { creditInfo: CreditInfo }) {
  return (
    <div className="credit-card">
      <h2>Mi Crédito</h2>

      <div className="credit-summary">
        <div>
          <label>Límite de Crédito</label>
          <span>${creditInfo.creditLimit.toFixed(2)}</span>
        </div>

        <div>
          <label>Crédito Usado</label>
          <span>${creditInfo.creditUsed.toFixed(2)}</span>
        </div>

        <div className="available">
          <label>Crédito Disponible</label>
          <span>${creditInfo.creditAvailable.toFixed(2)}</span>
        </div>
      </div>

      <div className="debt-info">
        <div>
          <label>Deuda Pendiente</label>
          <span>${creditInfo.outstandingBalance.toFixed(2)}</span>
        </div>

        {creditInfo.hasPassDuePayments && (
          <div className="alert">
            ⚠️ Tienes pagos vencidos
          </div>
        )}

        {creditInfo.nextPayment && (
          <div className="next-payment">
            <label>Próximo Pago</label>
            <span>
              ${creditInfo.nextPayment.amount.toFixed(2)} -{" "}
              {new Date(creditInfo.nextPaymentDate!).toLocaleDateString()}
            </span>
          </div>
        )}
      </div>

      <div className="status">
        Estado: {creditInfo.creditStatus || "Sin estado"}
      </div>
    </div>
  );
}
```

## Manejo de Errores Recomendado

```typescript
try {
  const creditInfo = await getCreditInfo(token);

  // Mostrar información de crédito
  if (creditInfo.hasActiveCredit) {
    showCreditInfo(creditInfo);
  } else {
    showNoCreditMessage();
  }

  // Mostrar alertas si hay pagos vencidos
  if (creditInfo.hasPassDuePayments) {
    showOverduePaymentsAlert(creditInfo.overduePayment);
  }

  // Mostrar próximo pago
  if (creditInfo.nextPayment) {
    showNextPaymentReminder(
      creditInfo.nextPayment.amount,
      creditInfo.nextPaymentDate
    );
  }
} catch (error: any) {
  if (error.message.includes("not authenticated")) {
    // Redirigir a login
    redirectToLogin();
  } else {
    // Mostrar error genérico
    showError("Error al cargar información de crédito");
  }
}
```

## Notas Importantes

1. **Actualización en Tiempo Real**: Los valores se calculan en tiempo real desde las transacciones de crédito
2. **Outstanding Balance**: Incluye todos los pagos no completados, no solo los vencidos
3. **Pagos Individuales**: `pendingPayment` y `overduePayment` retornan solo el primer pago encontrado. Para obtener todos los pagos, usar el endpoint de pagos
4. **Next Payment**: Retorna el pago con la fecha más cercana que no esté completado, ordenado por `paymentDate` ascendente. Incluye información básica de la compra asociada
5. **Formato de Fechas**: `lastCreditTransactionAt` y `nextPaymentDate` vienen en formato ISO 8601 (UTC)

## Changelog

- **2024-12-XX**: Endpoint creado para obtener información completa de crédito del usuario
