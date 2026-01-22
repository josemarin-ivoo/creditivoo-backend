# API de Puntos/Gemas del Usuario

## Descripción

Este endpoint retorna toda la información de puntos/gemas del usuario autenticado, incluyendo el total ganado, gemas actuales disponibles, nivel de experiencia, y transacciones recientes con fechas y razones. Diseñado para popular la pantalla de gemas del frontend.

## Endpoint

```
GET /api/points/me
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
    totalPoints: number; // Total de gemas ganadas (histórico)
    currentPoints: number; // Gemas disponibles actuales
    experienceLevel: number; // Nivel de experiencia actual
    experiencePoints: number; // Puntos de experiencia acumulados
    nextLevelExp: number; // Experiencia requerida para el siguiente nivel
    expToNextLevel: number; // Experiencia faltante para el siguiente nivel
    levelProgress: number; // Progreso al siguiente nivel (0-100)
    lastPointsEarnedAt: string | null; // Fecha de última vez que ganó puntos (ISO 8601)
    recentTransactions: Array<{
      id: number; // ID de la transacción
      amount: number; // Cantidad de puntos ganados (siempre positivo)
      date: string; // Fecha en formato YYYY-MM-DD
      reason: string; // Razón/descripción legible en español
      icon: string; // Nombre del icono a mostrar
      gemType: "green" | "purple"; // Tipo de gema (verde o morada)
    }>;
  }
}
```

### Ejemplo de Respuesta

```json
{
  "success": true,
  "data": {
    "totalPoints": 240,
    "currentPoints": 240,
    "experienceLevel": 1,
    "experiencePoints": 240,
    "nextLevelExp": 500,
    "expToNextLevel": 260,
    "levelProgress": 48,
    "lastPointsEarnedAt": "2025-12-09T10:30:00.000Z",
    "recentTransactions": [
      {
        "id": 45,
        "amount": 15,
        "date": "2025-12-09",
        "reason": "Por pagar tus cuotas a tiempo",
        "icon": "hourglass",
        "gemType": "green"
      },
      {
        "id": 44,
        "amount": 15,
        "date": "2025-11-19",
        "reason": "Por pagar tus cuotas a tiempo",
        "icon": "hourglass",
        "gemType": "green"
      },
      {
        "id": 43,
        "amount": 48,
        "date": "2025-11-08",
        "reason": "Por pagar tus cuotas a tiempo",
        "icon": "bills",
        "gemType": "green"
      },
      {
        "id": 42,
        "amount": 80,
        "date": "2025-10-28",
        "reason": "Compra especial",
        "icon": "gem",
        "gemType": "purple"
      }
    ]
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
  "error": "Error retrieving points information"
}
```

## Ejemplos de Uso

### JavaScript/TypeScript (Fetch API)

```typescript
interface PointsData {
  totalPoints: number;
  currentPoints: number;
  experienceLevel: number;
  experiencePoints: number;
  nextLevelExp: number;
  expToNextLevel: number;
  levelProgress: number;
  lastPointsEarnedAt: string | null;
  recentTransactions: Array<{
    id: number;
    amount: number;
    date: string;
    reason: string;
    icon: string;
    gemType: "green" | "purple";
  }>;
}

async function getPointsInfo(token: string): Promise<PointsData> {
  try {
    const response = await fetch(`${API_BASE_URL}/points/me`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Error retrieving points information");
    }

    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error("Error getting points info:", error);
    throw error;
  }
}

// Uso
const pointsData = await getPointsInfo(userToken);
console.log(`Total ganadas: ${pointsData.totalPoints}`);
console.log(`Gemas actuales: ${pointsData.currentPoints}`);
pointsData.recentTransactions.forEach((tx) => {
  console.log(`${tx.amount} gemas - ${tx.reason} (${tx.date})`);
});
```

### React Native (Axios)

```typescript
import axios from "axios";

interface PointsResponse {
  success: boolean;
  data: PointsData;
}

const getPointsInfo = async (token: string): Promise<PointsData> => {
  try {
    const response = await axios.get<PointsResponse>(
      `${API_BASE_URL}/points/me`,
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
        error.response.data.error || "Error retrieving points information"
      );
    }
    throw error;
  }
};
```

### React Hook Example

```typescript
import { useState, useEffect } from "react";

interface UsePointsResult {
  pointsData: PointsData | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

const usePoints = (token: string | null): UsePointsResult => {
  const [pointsData, setPointsData] = useState<PointsData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPoints = async () => {
    if (!token) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await getPointsInfo(token);
      setPointsData(data);
    } catch (err: any) {
      setError(err.message || "Error al obtener información de gemas");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPoints();
  }, [token]);

  return {
    pointsData,
    loading,
    error,
    refetch: fetchPoints,
  };
};
```

## Mapeo de Campos para el Frontend

### Header Summary

| Campo API                            | Campo Frontend  | Descripción                                                           |
| ------------------------------------ | --------------- | --------------------------------------------------------------------- |
| `totalPoints`                        | "Total ganadas" | Total de gemas ganadas históricamente (gemas verdes)                  |
| `currentPoints` o `experiencePoints` | Gemas actuales  | Gemas disponibles actuales (puede ser verde o morada según el diseño) |

**Nota:** En la imagen se muestra:

- "Total ganadas: 240" (gemas verdes) → `totalPoints`
- "94" (gemas moradas) → Podría ser `experiencePoints` o un tipo diferente de gema

### Transacciones Recientes

Cada transacción en `recentTransactions` contiene:

| Campo API | Uso en Frontend                 | Ejemplo                           |
| --------- | ------------------------------- | --------------------------------- |
| `amount`  | Mostrar con `+` y icono de gema | `+15` con icono verde             |
| `date`    | Formatear a DD/MM/YYYY          | `9/12/2025`                       |
| `reason`  | Texto descriptivo               | "Por pagar tus cuotas a tiempo"   |
| `icon`    | Nombre del icono a mostrar      | `"hourglass"`, `"bills"`, `"gem"` |
| `gemType` | Color del icono de gema         | `"green"` o `"purple"`            |

## Iconos Disponibles

El campo `icon` puede tener los siguientes valores:

- `"hourglass"` - Para pagos a tiempo/anticipados
- `"bills"` - Para pagos con mayor inicial
- `"gem"` - Para compras especiales/completadas
- `"star"` - Para otros tipos de puntos (fallback)

## Tipos de Gemas

- **Verde (`"green"`)**: Para la mayoría de acciones (pagos a tiempo, pagos anticipados, mayor inicial)
- **Morada (`"purple"`)**: Para compras completadas/especiales

## Formateo de Fecha

La fecha viene en formato `YYYY-MM-DD`. Para mostrarla como `DD/MM/YYYY`:

```typescript
function formatDate(dateString: string): string {
  const [year, month, day] = dateString.split("-");
  return `${day}/${month}/${year}`;
}

// Uso
const formattedDate = formatDate("2025-12-09"); // "9/12/2025"
```

## Ejemplo de Componente React

```typescript
import React from "react";

interface GemsDashboardProps {
  pointsData: PointsData;
}

const GemsDashboard: React.FC<GemsDashboardProps> = ({ pointsData }) => {
  const formatDate = (dateString: string) => {
    const [year, month, day] = dateString.split("-");
    return `${day}/${month}/${year}`;
  };

  const getGemIcon = (gemType: "green" | "purple") => {
    return gemType === "green" ? "🟢" : "🟣";
  };

  const getActionIcon = (iconName: string) => {
    const icons: Record<string, string> = {
      hourglass: "⏳",
      bills: "💰",
      gem: "💎",
      star: "⭐",
    };
    return icons[iconName] || "⭐";
  };

  return (
    <div className="gems-dashboard">
      {/* Header Summary */}
      <div className="gems-summary">
        <div className="total-earned">
          <span>Total ganadas:</span>
          <span className="amount">{pointsData.totalPoints}</span>
          <span className="gem-icon green">🟢</span>
        </div>
        <div className="current-gems">
          <span className="amount">{pointsData.currentPoints}</span>
          <span className="gem-icon purple">🟣</span>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="recent-transactions">
        <h3>Transacciones recientes:</h3>
        {pointsData.recentTransactions.map((tx) => (
          <div key={tx.id} className="transaction-item">
            <div className="transaction-left">
              <span className="points-amount">
                +{tx.amount} {getGemIcon(tx.gemType)}
              </span>
              <span className="transaction-date">
                {formatDate(tx.date)}
              </span>
            </div>
            <div className="transaction-right">
              <span className="transaction-icon">
                {getActionIcon(tx.icon)}
              </span>
              <span className="transaction-reason">{tx.reason}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Footer Info */}
      <div className="gems-info">
        <p>
          Tus gemas crecen según tu comportamiento en Creditivoo. Se acreditan
          automáticamente cuando completas acciones que aportan a tu progreso.
        </p>
        <a href="/como-ganar-gemas">¿Cómo puedo ganar gemas?</a>
      </div>
    </div>
  );
};
```

## Razones de Transacciones

Las razones pueden ser:

- **"Por pagar tus cuotas a tiempo"** - Para `PAYMENT_ON_TIME`
- **"Por pagar tus cuotas antes de tiempo"** - Para `PAYMENT_EARLY`
- **"Por elegir plan con mayor pago inicial"** - Para `HIGH_INITIAL_PAYMENT`
- **"Compra especial"** - Para `PURCHASE_COMPLETED`

## Notas Importantes

1. **Orden de Transacciones**: Las transacciones están ordenadas por fecha descendente (más recientes primero)
2. **Límite**: Se retornan las últimas 10 transacciones
3. **Formato de Fecha**: La fecha viene en formato ISO (YYYY-MM-DD), el frontend debe formatearla
4. **Gem Types**: Usa `gemType` para determinar el color del icono de gema
5. **Icons**: El campo `icon` indica qué icono mostrar junto a la razón

## Changelog

- **2024-12-XX**: Endpoint creado para obtener información completa de puntos/gemas del usuario con transacciones recientes
