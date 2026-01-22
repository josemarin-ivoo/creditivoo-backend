# API: Obtener Última Tasa de Cambio en Bs (VES)

## Endpoint

```
GET /api/exchange-rates/latest-ves
```

## Descripción

Obtiene la última tasa de cambio en Bolívares (VES) activa. Si el usuario tiene un `tenantId` asociado, devuelve la tasa específica de ese tenant. Si no tiene `tenantId`, devuelve la última tasa VES global.

## Autenticación

Requiere autenticación mediante JWT token en el header.

## Headers

```
Authorization: Bearer <token>
Content-Type: application/json
```

## Parámetros

No requiere parámetros en la URL ni en el body.

## Respuestas

### ✅ Éxito (200 OK)

Devuelve el objeto de la última tasa de cambio en VES:

```json
{
  "id": 1,
  "currency": "VES",
  "source": "BCV",
  "rate": 36.5,
  "tenantId": 1,
  "userId": 1,
  "branchId": null,
  "createdAt": "2024-01-15T10:30:00.000Z",
  "updatedAt": "2024-01-15T10:30:00.000Z"
}
```

**Campos:**
- `id` (number): ID de la tasa de cambio
- `currency` (string): Moneda, siempre será `"VES"`
- `source` (string): Fuente de la tasa (`"BCV"` o `"MONITOR"`)
- `rate` (number): Valor de la tasa de cambio
- `tenantId` (number | null): ID del tenant (si aplica)
- `userId` (number | null): ID del usuario que creó/actualizó la tasa
- `branchId` (number | null): ID de la sucursal (si aplica)
- `createdAt` (string): Fecha de creación (ISO 8601)
- `updatedAt` (string): Fecha de última actualización (ISO 8601)

### ❌ Error: No encontrado (404)

```json
{
  "error": "No se encontró tasa de cambio en Bs activa"
}
```

### ❌ Error: Servidor (500)

```json
{
  "error": "Error al obtener la última tasa de cambio en Bs"
}
```

## Ejemplos de Uso

### JavaScript/TypeScript (Fetch API)

```typescript
async function getLatestVesRate(token: string) {
  try {
    const response = await fetch('/api/exchange-rates/latest-ves', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error('No se encontró tasa de cambio en Bs activa');
      }
      throw new Error('Error al obtener la tasa de cambio');
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
}

// Uso
const token = 'tu-jwt-token';
const latestRate = await getLatestVesRate(token);
console.log('Última tasa VES:', latestRate.rate);
```

### Axios

```typescript
import axios from 'axios';

async function getLatestVesRate(token: string) {
  try {
    const response = await axios.get('/api/exchange-rates/latest-ves', {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
    return response.data;
  } catch (error: any) {
    if (error.response?.status === 404) {
      throw new Error('No se encontró tasa de cambio en Bs activa');
    }
    throw new Error('Error al obtener la tasa de cambio');
  }
}

// Uso
const token = 'tu-jwt-token';
const latestRate = await getLatestVesRate(token);
console.log('Última tasa VES:', latestRate.rate);
```

### React Hook (Custom Hook)

```typescript
import { useState, useEffect } from 'react';
import axios from 'axios';

interface ExchangeRate {
  id: number;
  currency: string;
  source: string;
  rate: number;
  tenantId: number | null;
  userId: number | null;
  branchId: number | null;
  createdAt: string;
  updatedAt: string;
}

export function useLatestVesRate(token: string | null) {
  const [rate, setRate] = useState<ExchangeRate | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    const fetchRate = async () => {
      try {
        setLoading(true);
        const response = await axios.get('/api/exchange-rates/latest-ves', {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
        setRate(response.data);
        setError(null);
      } catch (err: any) {
        if (err.response?.status === 404) {
          setError('No se encontró tasa de cambio en Bs activa');
        } else {
          setError('Error al obtener la tasa de cambio');
        }
        setRate(null);
      } finally {
        setLoading(false);
      }
    };

    fetchRate();
  }, [token]);

  return { rate, loading, error };
}

// Uso en componente
function ExchangeRateDisplay() {
  const token = 'tu-jwt-token'; // Obtener del contexto/auth
  const { rate, loading, error } = useLatestVesRate(token);

  if (loading) return <div>Cargando tasa de cambio...</div>;
  if (error) return <div>Error: {error}</div>;
  if (!rate) return <div>No hay tasa disponible</div>;

  return (
    <div>
      <h3>Tasa de Cambio en Bs</h3>
      <p>Fuente: {rate.source}</p>
      <p>Tasa: {rate.rate}</p>
      <p>Actualizada: {new Date(rate.updatedAt).toLocaleString()}</p>
    </div>
  );
}
```

### Vue 3 Composition API

```typescript
import { ref, onMounted } from 'vue';
import axios from 'axios';

interface ExchangeRate {
  id: number;
  currency: string;
  source: string;
  rate: number;
  tenantId: number | null;
  userId: number | null;
  branchId: number | null;
  createdAt: string;
  updatedAt: string;
}

export function useLatestVesRate(token: string | null) {
  const rate = ref<ExchangeRate | null>(null);
  const loading = ref<boolean>(true);
  const error = ref<string | null>(null);

  const fetchRate = async () => {
    if (!token) {
      loading.value = false;
      return;
    }

    try {
      loading.value = true;
      const response = await axios.get('/api/exchange-rates/latest-ves', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      rate.value = response.data;
      error.value = null;
    } catch (err: any) {
      if (err.response?.status === 404) {
        error.value = 'No se encontró tasa de cambio en Bs activa';
      } else {
        error.value = 'Error al obtener la tasa de cambio';
      }
      rate.value = null;
    } finally {
      loading.value = false;
    }
  };

  onMounted(() => {
    fetchRate();
  });

  return { rate, loading, error, refetch: fetchRate };
}

// Uso en componente
<script setup lang="ts">
import { useLatestVesRate } from '@/composables/useLatestVesRate';

const token = 'tu-jwt-token'; // Obtener del store/auth
const { rate, loading, error } = useLatestVesRate(token);
</script>

<template>
  <div v-if="loading">Cargando tasa de cambio...</div>
  <div v-else-if="error">Error: {{ error }}</div>
  <div v-else-if="rate">
    <h3>Tasa de Cambio en Bs</h3>
    <p>Fuente: {{ rate.source }}</p>
    <p>Tasa: {{ rate.rate }}</p>
    <p>Actualizada: {{ new Date(rate.updatedAt).toLocaleString() }}</p>
  </div>
</template>
```

## Notas Importantes

1. **Autenticación requerida**: El endpoint requiere un token JWT válido en el header `Authorization`.

2. **Tenant opcional**: Si el usuario tiene un `tenantId`, se filtra por ese tenant. Si no, devuelve la última tasa VES global.

3. **Ordenamiento**: La tasa se ordena por `createdAt` descendente, por lo que siempre devuelve la más reciente.

4. **Moneda fija**: Este endpoint siempre devuelve tasas con `currency: "VES"`. Para otras monedas, usa otros endpoints.

5. **Manejo de errores**: Siempre maneja el caso 404 cuando no hay tasas disponibles.

## Tipos TypeScript

```typescript
// Tipos para usar en el frontend
export enum Currency {
  USD = 'USD',
  VES = 'VES',
  EUR = 'EUR',
}

export enum RateSource {
  BCV = 'BCV',
  MONITOR = 'MONITOR',
}

export interface ExchangeRate {
  id: number;
  currency: Currency;
  source: RateSource;
  rate: number;
  tenantId: number | null;
  userId: number | null;
  branchId: number | null;
  createdAt: string;
  updatedAt: string;
}
```

