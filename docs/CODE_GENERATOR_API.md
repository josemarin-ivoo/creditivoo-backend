# API: Generador de Código Basado en Tiempo

## Endpoint

```
GET /api/code-generator/current
```

## Descripción

Genera un código de 6 dígitos basado en tiempo usando un algoritmo SHA-256. El código cambia cada 5 minutos (300 segundos) y es determinístico basado en el tiempo actual.

**Algoritmo:**

1. Obtiene el tiempo actual en segundos (epoch)
2. Divide por 300 (timeStep de 5 minutos)
3. Concatena el secreto `"fdlpro123!"` + timeStep
4. Calcula el hash SHA-256 del string
5. Toma los primeros 4 bytes del hash
6. Convierte a número y aplica módulo 1000000
7. Formatea como string de 6 dígitos con ceros a la izquierda

## Autenticación

Requiere una API key pública en el header. **No requiere autenticación JWT.**

## Headers

```
x-api-key: <PUBLIC_API_KEY>
Content-Type: application/json
```

**Nota:** El valor de `PUBLIC_API_KEY` debe estar configurado en las variables de entorno del servidor.

## Parámetros

No requiere parámetros en la URL ni en el body.

## Respuestas

### ✅ Éxito (200 OK)

```json
{
  "code": "123456",
  "timestamp": 1704067200,
  "timeStep": 5680224
}
```

**Campos:**

- `code` (string): Código de 6 dígitos generado
- `timestamp` (number): Timestamp Unix actual en segundos
- `timeStep` (number): Time step actual (timestamp / 300)

### ❌ Error: No autorizado (401)

```json
{
  "message": "Unauthorized: Public API key is required",
  "error": "Missing API key in header"
}
```

O si la API key es inválida:

```json
{
  "message": "Unauthorized: Invalid API key",
  "error": "API key mismatch"
}
```

### ❌ Error: Servidor (500)

```json
{
  "error": "Failed to generate code",
  "message": "Internal server error"
}
```

## Ejemplos de Uso

### JavaScript/TypeScript (Fetch API)

```typescript
async function getCurrentCode(apiKey: string) {
  try {
    const response = await fetch("/api/code-generator/current", {
      method: "GET",
      headers: {
        "x-api-key": apiKey,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data.code;
  } catch (error) {
    console.error("Error:", error);
    throw error;
  }
}

// Uso
const apiKey = "tu-public-api-key"; // Obtener de variables de entorno
const code = await getCurrentCode(apiKey);
console.log("Current code:", code);
```

### Axios

```typescript
import axios from "axios";

async function getCurrentCode(apiKey: string) {
  try {
    const response = await axios.get("/api/code-generator/current", {
      headers: {
        "x-api-key": apiKey,
      },
    });
    return response.data.code;
  } catch (error: any) {
    if (error.response?.status === 401) {
      throw new Error("Invalid API key");
    }
    throw new Error("Failed to get code");
  }
}

// Uso
const apiKey = "tu-public-api-key";
const code = await getCurrentCode(apiKey);
console.log("Current code:", code);
```

### cURL

```bash
curl -X GET \
  http://localhost:3000/api/code-generator/current \
  -H 'x-api-key: tu-public-api-key' \
  -H 'Content-Type: application/json'
```

### React Native / Mobile

```typescript
import axios from "axios";

const API_KEY = "tu-public-api-key"; // Configurar en variables de entorno

export async function getCurrentCode(): Promise<string> {
  try {
    const response = await axios.get(
      "https://api.tudominio.com/api/code-generator/current",
      {
        headers: {
          "x-api-key": API_KEY,
        },
      }
    );
    return response.data.code;
  } catch (error: any) {
    console.error("Error getting code:", error);
    throw error;
  }
}

// Uso en componente
const code = await getCurrentCode();
console.log("Current code:", code);
```

## Configuración del Servidor

Para que el endpoint funcione, debes configurar la variable de entorno `PUBLIC_API_KEY`:

```bash
# .env
PUBLIC_API_KEY=fdlpro-api-key-2024
```

**Recomendación:** Usa una API key segura y única en producción. No la compartas públicamente.

## Características del Código

1. **Basado en tiempo**: El código cambia cada 5 minutos (300 segundos)
2. **Determinístico**: El mismo timeStep siempre genera el mismo código
3. **6 dígitos**: El código siempre tiene 6 dígitos con ceros a la izquierda si es necesario
4. **Fallback**: Si hay un error, retorna el código `"902717"` (igual que la implementación Java)

## Notas Importantes

1. **API Key requerida**: El endpoint requiere la API key en el header `x-api-key`
2. **Sin autenticación JWT**: Este es un endpoint público, no requiere token de usuario
3. **Time step de 5 minutos**: El código es válido por 5 minutos antes de cambiar
4. **Algoritmo idéntico**: La implementación replica exactamente el algoritmo Java original

## Seguridad

- El endpoint está protegido por API key pública
- El secreto `"fdlpro123!"` está hardcodeado en el código (igual que en Java)
- La API key debe mantenerse segura y no compartirse públicamente
- Considera rotar la API key periódicamente en producción
