# API de Movimientos de Crédito

## Descripción

Este endpoint retorna todos los movimientos de crédito del usuario autenticado, incluyendo compras, pagos, reembolsos y asignaciones de crédito. Los movimientos están ordenados por fecha (más recientes primero) y formateados para fácil uso en el frontend.

## Endpoint

```
GET /api/credit/movements
```

## Autenticación

**Requerida:** Sí

El endpoint requiere un token de autenticación válido en el header:

```
Authorization: Bearer <token>
```

## Parámetros de Query (Opcionales)

| Parámetro | Tipo     | Descripción                                      | Default |
| --------- | -------- | ------------------------------------------------ | ------- |
| `limit`   | `number` | Máximo número de movimientos a retornar (1-100)  | 100     |
| `offset`  | `number` | Número de movimientos a omitir (para paginación) | 0       |

## Respuesta Exitosa

### Status Code: `200 OK`

### Response Body

```typescript
{
  success: boolean;
  data: Array<{
    id: number; // ID de la transacción
    type: string; // Tipo: "purchase" | "payment" | "refund" | "credit_granted"
    amount: number; // Monto (negativo para compras, positivo para pagos)
    description: string; // Descripción legible (e.g., "Compra en IVOO APP")
    status: string; // Estado (e.g., "Compra Exitosa", "Abono Exitoso")
    date: string; // Fecha del movimiento (ISO 8601)
    purchase?: {
      // Información de compra (si aplica)
      id: number;
      totalAmount: number;
      status: string;
      store?: {
        id: number;
        name: string;
      } | null;
      product?: {
        id: number;
        name: string;
      } | null;
      device?: {
        id: number;
        name: string;
      } | null;
    } | null;
    payment?: {
      // Información de pago (si aplica)
      id: number;
      amount: number;
      status: string;
      paymentDate: string;
    } | null;
    balanceAfter: number; // Balance de crédito después de esta transacción
    createdAt: string; // Fecha de creación (ISO 8601)
  }>;
  count: number; // Número de movimientos retornados
}
```

### Ejemplo de Respuesta

```json
{
  "success": true,
  "data": [
    {
      "id": 45,
      "type": "purchase",
      "amount": -100.0,
      "description": "Compra en IVOO APP",
      "status": "Compra Exitosa",
      "date": "2024-01-15T10:30:00.000Z",
      "purchase": {
        "id": 123,
        "totalAmount": 2000.0,
        "status": "IN_PROGRESS",
        "store": {
          "id": 5,
          "name": "IVOO APP"
        },
        "product": {
          "id": 10,
          "name": "iPhone 15"
        },
        "device": null
      },
      "payment": null,
      "balanceAfter": 4900.0,
      "createdAt": "2024-01-15T10:30:00.000Z"
    },
    {
      "id": 44,
      "type": "payment",
      "amount": 100.0,
      "description": "Abono de cuota",
      "status": "Abono Exitoso",
      "date": "2024-01-14T14:20:00.000Z",
      "purchase": null,
      "payment": {
        "id": 456,
        "amount": 100.0,
        "status": "COMPLETED",
        "paymentDate": "2024-01-14T00:00:00.000Z"
      },
      "balanceAfter": 5000.0,
      "createdAt": "2024-01-14T14:20:00.000Z"
    },
    {
      "id": 43,
      "type": "purchase",
      "amount": -200.0,
      "description": "Compra en Tienda IVOO",
      "status": "Compra Exitosa",
      "date": "2024-01-13T09:15:00.000Z",
      "purchase": {
        "id": 122,
        "totalAmount": 2000.0,
        "status": "COMPLETED",
        "store": {
          "id": 3,
          "name": "Tienda Centro"
        },
        "product": null,
        "device": {
          "id": 8,
          "name": "Samsung Galaxy S24"
        }
      },
      "payment": null,
      "balanceAfter": 5100.0,
      "createdAt": "2024-01-13T09:15:00.000Z"
    }
  ],
  "count": 3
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
  "error": "Error retrieving credit movements"
}
```

## Ejemplos de Uso

### JavaScript/TypeScript (Fetch API)

```typescript
interface CreditMovement {
  id: number;
  type: "purchase" | "payment" | "refund" | "credit_granted";
  amount: number;
  description: string;
  status: string;
  date: string;
  purchase?: any | null;
  payment?: any | null;
  balanceAfter: number;
  createdAt: string;
}

async function getCreditMovements(
  token: string,
  limit?: number,
  offset?: number
): Promise<CreditMovement[]> {
  try {
    const params = new URLSearchParams();
    if (limit) params.append("limit", limit.toString());
    if (offset) params.append("offset", offset.toString());

    const response = await fetch(
      `${API_BASE_URL}/credit/movements?${params.toString()}`,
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
      throw new Error(error.error || "Error retrieving credit movements");
    }

    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error("Error getting credit movements:", error);
    throw error;
  }
}

// Uso
const movements = await getCreditMovements(userToken, 50, 0);
movements.forEach((movement) => {
  console.log(
    `${movement.description}: $${Math.abs(movement.amount)} (${movement.status})`
  );
});
```

### React Native (Axios)

```typescript
import axios from "axios";

interface CreditMovementsResponse {
  success: boolean;
  data: CreditMovement[];
  count: number;
}

const getCreditMovements = async (
  token: string,
  limit?: number,
  offset?: number
): Promise<CreditMovement[]> => {
  try {
    const response = await axios.get<CreditMovementsResponse>(
      `${API_BASE_URL}/credit/movements`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params: {
          limit,
          offset,
        },
      }
    );
    return response.data.data;
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data.error || "Error retrieving credit movements"
      );
    }
    throw error;
  }
};
```

### React Hook Example

```typescript
import { useState, useEffect } from "react";

interface UseCreditMovementsResult {
  movements: CreditMovement[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
  loadMore: () => void;
}

const useCreditMovements = (
  token: string | null,
  pageSize: number = 20
): UseCreditMovementsResult => {
  const [movements, setMovements] = useState<CreditMovement[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offset, setOffset] = useState(0);

  const fetchMovements = async (reset: boolean = false) => {
    if (!token) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const currentOffset = reset ? 0 : offset;
      const result = await getCreditMovements(token, pageSize, currentOffset);

      if (reset) {
        setMovements(result);
        setOffset(pageSize);
      } else {
        setMovements((prev) => [...prev, ...result]);
        setOffset((prev) => prev + pageSize);
      }
    } catch (err: any) {
      setError(err.message || "Error al obtener movimientos de crédito");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMovements(true);
  }, [token]);

  return {
    movements,
    loading,
    error,
    refetch: () => fetchMovements(true),
    loadMore: () => fetchMovements(false),
  };
};
```

## Tipos de Movimientos

### 1. Purchase (Compra)

- **Tipo**: `"purchase"`
- **Amount**: Negativo (e.g., `-100.0`)
- **Descripción**: "Compra en IVOO APP" o "Compra en Tienda {nombre}"
- **Status**: "Compra Exitosa" o "Compra Pendiente"
- **Incluye**: Información de la compra (store, product, device)

### 2. Payment (Abono de Cuota)

- **Tipo**: `"payment"`
- **Amount**: Positivo (e.g., `100.0`)
- **Descripción**: "Abono de cuota"
- **Status**: "Abono Exitoso" o "Abono Pendiente"
- **Incluye**: Información del pago

### 3. Refund (Reembolso)

- **Tipo**: `"refund"`
- **Amount**: Positivo (e.g., `200.0`)
- **Descripción**: "Reembolso de compra"
- **Status**: "Reembolso Exitoso"
- **Incluye**: Información de la compra relacionada

### 4. Credit Granted (Asignación de Crédito)

- **Tipo**: `"credit_granted"`
- **Amount**: Positivo (e.g., `5000.0`)
- **Descripción**: "Asignación de crédito" o descripción personalizada
- **Status**: "Crédito Asignado"

## Agrupación por Fecha (Frontend)

El frontend puede agrupar los movimientos por fecha usando la propiedad `date`:

```typescript
function groupMovementsByDate(movements: CreditMovement[]) {
  const grouped: Record<string, CreditMovement[]> = {};

  movements.forEach((movement) => {
    const date = new Date(movement.date);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    let dateKey: string;
    if (date.toDateString() === today.toDateString()) {
      dateKey = "Hoy";
    } else if (date.toDateString() === yesterday.toDateString()) {
      dateKey = "Ayer";
    } else {
      dateKey = date.toLocaleDateString("es-ES", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    }

    if (!grouped[dateKey]) {
      grouped[dateKey] = [];
    }
    grouped[dateKey].push(movement);
  });

  return grouped;
}
```

## Ejemplo de UI Component

```typescript
function MovementsList({ movements }: { movements: CreditMovement[] }) {
  const grouped = groupMovementsByDate(movements);

  return (
    <div className="movements-container">
      <h2>Movimientos</h2>
      {Object.entries(grouped).map(([dateKey, dateMovements]) => (
        <div key={dateKey} className="date-group">
          <h3>{dateKey}</h3>
          {dateMovements.map((movement) => (
            <div
              key={movement.id}
              className={`movement-item ${movement.type}`}
            >
              <div className="movement-icon">
                {movement.type === "purchase" ? (
                  <ArrowUpIcon className="debit" />
                ) : (
                  <ArrowDownIcon className="credit" />
                )}
              </div>
              <div className="movement-info">
                <div className="movement-description">
                  {movement.description}
                </div>
                <div className="movement-status">{movement.status}</div>
              </div>
              <div className="movement-amount">
                {movement.amount < 0 ? "-" : ""} USD ${Math.abs(movement.amount).toFixed(2)}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
```

## Notas Importantes

1. **Orden**: Los movimientos están ordenados por fecha descendente (más recientes primero)
2. **Montos**:
   - Compras tienen montos negativos
   - Pagos, reembolsos y asignaciones tienen montos positivos
3. **Paginación**: Usa `limit` y `offset` para paginación
4. **CREDIT_PAYMENT**: Actualmente solo se muestran transacciones CREDIT_USED (compras), CREDIT_REFUND (reembolsos) y CREDIT_GRANTED (asignaciones). Si necesitas mostrar pagos de cuotas, estos deben crear transacciones CREDIT_PAYMENT cuando se completan.
5. **Información de Compra**: Solo disponible para movimientos tipo "purchase" o "refund"
6. **Información de Pago**: Solo disponible para movimientos tipo "payment"

## Changelog

- **2024-12-XX**: Endpoint creado para obtener todos los movimientos de crédito del usuario
