# API de Pagos MegaSoft

## Descripción

Este documento describe el endpoint para generar órdenes de pago con MegaSoft. El endpoint retorna una URL que debe ser usada en un WebView para procesar el pago.

## Base URL

```
https://your-api-domain.com/api/megasoft
```

## Autenticación

La mayoría de los endpoints requieren autenticación JWT. Incluir el token en el header:

```
Authorization: Bearer {token}
```

**Nota:** El endpoint `GET /api/megasoft/subscription-amount` no requiere autenticación ya que solo retorna información pública de precios.

---

## Endpoint: Crear Orden de Pago

### POST `/api/megasoft/payment-order`

Crea una orden de pago con MegaSoft y retorna una URL que debe ser usada en un WebView para procesar el pago.

#### Request

**Headers:**

```
Authorization: Bearer {token}
Content-Type: application/json
```

**Body (dos opciones):**

**Opción 1: Pago de Compra (con purchaseId)**

```json
{
  "purchaseId": 123
}
```

**Opción 2: Pago de Prueba (con amount)**

```json
{
  "amount": 50.0
}
```

**Campos:**

- `purchaseId` (number, opcional): ID de la compra para la cual se generará la orden de pago. Si se proporciona, el monto se extrae del purchase.
- `amount` (number, opcional): Monto fijo en USD para pagos de prueba. Debe ser mayor a 0. Si se proporciona, no se requiere `purchaseId`.

**Notas:**

- Debe proporcionar **exactamente uno** de los campos: `purchaseId` o `amount`.
- Si proporciona `purchaseId`, todos los demás datos (factura, monto, nombre, tipo de documento, cédula) se extraen automáticamente del purchase y del usuario asociado.
- Si proporciona `amount` (pago de prueba), los datos del usuario (nombre, tipo de documento, cédula) se extraen del usuario autenticado, y el `factura` se genera automáticamente como `TEST_{userId}_{timestamp}`.

#### Respuesta Exitosa

**Status Code:** `200 OK`

```json
{
  "message": "Payment order created successfully",
  "paymentUrl": "https://paytest.megasoft.com.ve/action/paymentgatewayuniversal-data?control=123456&tipo=V",
  "referencia": "123456"
}
```

**Campos:**

- `paymentUrl` (string): URL completa para usar en el WebView
- `referencia` (string): Número de referencia generado por MegaSoft

#### Errores

**400 Bad Request:**

```json
{
  "message": "Validation error",
  "errors": [
    {
      "field": "purchaseId",
      "message": "Debe proporcionar purchaseId o amount (para pagos de prueba)"
    }
  ]
}
```

O si el monto es inválido:

```json
{
  "message": "Validation error",
  "errors": [
    {
      "field": "amount",
      "message": "El amount debe ser mayor a 0"
    }
  ]
}
```

**401 Unauthorized:**

```json
{
  "message": "User not authenticated"
}
```

**500 Internal Server Error:**

```json
{
  "message": "Failed to create payment order",
  "error": "MegaSoft API error (400): Invalid request"
}
```

---

## Ejemplo de Uso en React Native

### Ejemplo 1: Pago de Compra (con purchaseId)

```typescript
import { WebView } from 'react-native-webview';
import { useState } from 'react';

const PaymentScreen = () => {
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const createPaymentOrder = async (purchaseId: number) => {
    setIsLoading(true);

    try {
      const response = await fetch('https://your-api-domain.com/api/megasoft/payment-order', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${yourToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          purchaseId: purchaseId, // ID de la compra
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      // Usar la URL en el WebView
      setPaymentUrl(data.paymentUrl);
    } catch (error) {
      console.error('Error creating payment order:', error);
      Alert.alert('Error', 'No se pudo crear la orden de pago');
    } finally {
      setIsLoading(false);
    }
  };

  if (paymentUrl) {
    return (
      <WebView
        source={{ uri: paymentUrl }}
        style={{ flex: 1 }}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        onNavigationStateChange={(navState) => {
          // Manejar cambios de navegación (ej: cuando el pago se completa)
          console.log('Navigation changed:', navState.url);
        }}
      />
    );
  }

  return (
    <View>
      <Button
        title="Crear Orden de Pago"
        onPress={() => createPaymentOrder(123)}
        loading={isLoading}
      />
    </View>
  );
};
```

### Ejemplo 2: Pago de Prueba (con amount fijo)

```typescript
import { WebView } from 'react-native-webview';
import { useState } from 'react';

const TestPaymentScreen = () => {
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const createTestPaymentOrder = async (amount: number) => {
    setIsLoading(true);

    try {
      const response = await fetch('https://your-api-domain.com/api/megasoft/payment-order', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${yourToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amount, // Monto fijo en USD para prueba (ej: 50.0)
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      // Usar la URL en el WebView
      setPaymentUrl(data.paymentUrl);
    } catch (error) {
      console.error('Error creating test payment order:', error);
      Alert.alert('Error', 'No se pudo crear la orden de pago de prueba');
    } finally {
      setIsLoading(false);
    }
  };

  if (paymentUrl) {
    return (
      <WebView
        source={{ uri: paymentUrl }}
        style={{ flex: 1 }}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        onNavigationStateChange={(navState) => {
          // Manejar cambios de navegación (ej: cuando el pago se completa)
          console.log('Navigation changed:', navState.url);
        }}
      />
    );
  }

  return (
    <View>
      <Button
        title="Crear Orden de Pago de Prueba ($50)"
        onPress={() => createTestPaymentOrder(50.0)}
        loading={isLoading}
      />
    </View>
  );
};
```

---

## Notas Importantes

1. **Autenticación Requerida**: El endpoint requiere un token JWT válido en el header `Authorization`.

2. **Autorización**: El purchase debe pertenecer al usuario autenticado. Si intentas crear una orden de pago para un purchase de otro usuario, recibirás un error 500.

3. **Extracción Automática de Datos**: El endpoint extrae automáticamente los siguientes datos del purchase:
   - **factura**: Usa el `invoiceNumber` del purchase si existe, de lo contrario usa el `id` del purchase
   - **monto**: Usa el `totalAmount` del purchase
   - **nombre**: Combina `name` y `lastname` del usuario asociado al purchase
   - **tipo**: Extrae la primera letra del documento del usuario (V, J, G, E, P)
   - **cedula_rif**: Extrae el documento del usuario sin la letra inicial (solo números)

4. **Validaciones**:
   - **Para pagos con purchaseId:**
     - El purchase debe existir
     - El purchase debe pertenecer al usuario autenticado
     - El monto del purchase debe ser mayor a 0
   - **Para pagos de prueba con amount:**
     - El amount debe ser mayor a 0
     - El amount debe ser un número válido
   - **Para ambos casos:**
     - El usuario debe tener un documento válido (opcional, según MegaSoft)
     - El tipo de documento debe ser V, J, G, E o P (si se proporciona)
     - El usuario debe tener nombre y apellido (opcional, según MegaSoft)

5. **URL de Pago**: La `paymentUrl` retornada debe ser usada directamente en un WebView. No requiere autenticación adicional.

6. **Pagos de Prueba**: Cuando se usa `amount` (sin `purchaseId`), el sistema crea un pago de prueba con el monto fijo especificado. El `factura` se genera automáticamente como `TEST_{userId}_{timestamp}` para identificación. Este modo es útil para pruebas y certificaciones de MegaSoft.

7. **Variables de Entorno**: El backend usa las siguientes variables de entorno (configuradas en el servidor):
   - `MEGASOFT_BASE_URL`: URL base de la API de MegaSoft (default: `https://paytest.megasoft.com.ve/action`)
   - `MEGASOFT_COD_AFILIACION`: Código de afiliación (default: `20250811`)
   - `MEGASOFT_USER`: Usuario de MegaSoft (default: `ivoouniv`)
   - `MEGASOFT_PASSWORD`: Contraseña de MegaSoft (default: `Caracas123.1`)

8. **Manejo de Errores**: Si la API de MegaSoft retorna un error, el endpoint retornará un error 500 con el mensaje de error específico.

---

## Flujo Completo

1. **Frontend**: El usuario completa el formulario de pago
2. **Frontend**: Llama al endpoint `POST /api/megasoft/payment-order` con los datos
3. **Backend**: Crea la orden de pago con MegaSoft y retorna la URL
4. **Frontend**: Muestra la URL en un WebView
5. **Usuario**: Completa el pago en el WebView de MegaSoft
6. **MegaSoft**: Procesa el pago y redirige al usuario

---

## Endpoint: Confirmar Estado de Pago

### POST `/api/megasoft/payment/confirm`

Confirma el estado del pago consultando MegaSoft usando QueryStatus. **Este es la única fuente de verdad para la confirmación de pagos.** El redirect del WebView NO confirma el pago.

#### Request

**Headers:**

```
Authorization: Bearer {token}
Content-Type: application/json
```

**Body:**

```json
{
  "control": "1234567890123456789",
  "purchaseId": 123,
  "tipo": "CREDITO"
}
```

**Campos:**

- `control` (string, requerido): Número de referencia (referencia) retornado por el endpoint `payment-order` o `subscription-payment-order`
- `purchaseId` (number, opcional): ID de la compra (requerido para pagos de compras, opcional para suscripciones)
- `tipo` (string, opcional): Tipo de transacción (CREDITO, C2P, P2C, ZELLE, etc.)

#### Respuesta Exitosa

**Status Code:** `200 OK`

```json
{
  "message": "Payment status confirmed",
  "status": "APPROVED",
  "description": "Transacción aprobada",
  "estado": "A",
  "codigo": "00",
  "authid": "123456",
  "referencia": "1234567890123456789"
}
```

**Campos:**

- `status` (string): Estado del pago (`APPROVED`, `PENDING`, `REJECTED`)
- `description` (string): Descripción del estado desde MegaSoft
- `estado` (string): Estado desde MegaSoft (`A` = Aprobada, `P` = Pendiente, `C` = Pendiente, `R` = Rechazada)
- `codigo` (string, opcional): Código de respuesta
- `authid` (string, opcional): ID de autorización
- `referencia` (string, opcional): Número de referencia

#### Errores

**400 Bad Request:**

```json
{
  "message": "Control (referencia) is required"
}
```

**Nota:** Para pagos de suscripción, el campo `purchaseId` no es requerido y puede omitirse del body.

**401 Unauthorized:**

```json
{
  "message": "User not authenticated"
}
```

**403 Forbidden:**

```json
{
  "message": "Purchase does not belong to the authenticated user"
}
```

**500 Internal Server Error:**

```json
{
  "message": "Failed to confirm payment",
  "error": "Detectamos un problema en la plataforma bancaria, intente nuevamente"
}
```

#### Lógica de Negocio

El backend determina el estado del pago basándose en el `estado` retornado por MegaSoft:

**Para Pagos de Compras (`PURCHASE`):**

- **`estado === 'A'`** → `status: "APPROVED"`
  - Actualiza el purchase a `IN_PROGRESS`
  - Marca el pago inicial como `COMPLETED`
  - Reserva crédito si no está reservado

- **`estado === 'P'` o `estado === 'C'`** → `status: "PENDING"`
  - Mantiene el purchase en `PENDING_INVOICE` o estado actual

- **`estado === 'R'`** → `status: "REJECTED"`
  - No cambia el estado del purchase

**Para Pagos de Suscripción (`PLUS_SUBSCRIPTION`):**

- **`estado === 'A'`** → `status: "APPROVED"`
  - Actualiza `isPlusUser = true` en el usuario
  - No afecta purchases ni créditos

- **`estado === 'P'` o `estado === 'C'`** → `status: "PENDING"`
  - Mantiene el estado actual del usuario

- **`estado === 'R'`** → `status: "REJECTED"`
  - No cambia el estado del usuario

#### Ejemplo de Uso en React Native

**Para Pagos de Compras:**

```typescript
const confirmPurchasePayment = async (control: string, purchaseId: number) => {
  try {
    const response = await fetch(
      "https://your-api-domain.com/api/megasoft/payment/confirm",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${yourToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          control: control, // referencia from payment-order
          purchaseId: purchaseId,
          tipo: "CREDITO", // optional
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    if (data.status === "APPROVED") {
      Alert.alert("Éxito", "El pago ha sido aprobado");
    } else if (data.status === "PENDING") {
      Alert.alert("Pendiente", "El pago está siendo procesado");
    } else if (data.status === "REJECTED") {
      Alert.alert("Rechazado", data.description || "El pago fue rechazado");
    }
  } catch (error) {
    console.error("Error confirming payment:", error);
    Alert.alert("Error", "No se pudo confirmar el estado del pago");
  }
};
```

**Para Pagos de Suscripción:**

```typescript
const confirmSubscriptionPayment = async (control: string) => {
  try {
    const response = await fetch(
      "https://your-api-domain.com/api/megasoft/payment/confirm",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${yourToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          control: control, // referencia from subscription-payment-order
          // purchaseId no es requerido para suscripciones
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    if (data.status === "APPROVED") {
      Alert.alert("Éxito", "Tu suscripción Plus ha sido activada");
      // El usuario ahora tiene isPlusUser = true
    } else if (data.status === "PENDING") {
      Alert.alert("Pendiente", "El pago está siendo procesado");
    } else if (data.status === "REJECTED") {
      Alert.alert("Rechazado", data.description || "El pago fue rechazado");
    }
  } catch (error) {
    console.error("Error confirming subscription payment:", error);
    Alert.alert("Error", "No se pudo confirmar el estado del pago");
  }
};
```

---

## Flujo Completo de Pago

1. **Frontend**: Usuario selecciona un purchase y solicita pagar
2. **Frontend**: Llama a `POST /api/megasoft/payment-order` con `purchaseId`
3. **Backend**: Genera orden de pago con MegaSoft y retorna `paymentUrl` y `referencia`
4. **Frontend**: Muestra `paymentUrl` en WebView
5. **Usuario**: Completa el pago en el WebView de MegaSoft
6. **Frontend**: Después de que el usuario cierra el WebView, llama a `POST /api/megasoft/payment/confirm` con `control` (referencia) y `purchaseId`
7. **Backend**: Consulta el estado real usando QueryStatus (única fuente de verdad)
8. **Backend**: Actualiza el purchase y payment según el estado
9. **Frontend**: Muestra el resultado al usuario

**⚠️ IMPORTANTE**: Nunca confíes en el redirect del WebView o parámetros del frontend. Solo el endpoint de confirmación es la fuente de verdad.

---

## Endpoint: Crear Orden de Pago de Suscripción

### POST `/api/megasoft/subscription-payment-order`

Crea una orden de pago para la suscripción Plus con MegaSoft y retorna una URL que debe ser usada en un WebView para procesar el pago. El monto de la suscripción está hardcodeado a 50.

#### Request

**Headers:**

```
Authorization: Bearer {token}
Content-Type: application/json
```

**Body:**

```json
{}
```

**Nota:** No se requiere ningún campo en el body. El monto de la suscripción (50) está hardcodeado en el backend.

#### Respuesta Exitosa

**Status Code:** `200 OK`

```json
{
  "message": "Subscription payment order created successfully",
  "paymentUrl": "https://paytest.megasoft.com.ve/action/paymentgatewayuniversal-data?control=123456&tipo=V",
  "referencia": "123456"
}
```

**Campos:**

- `paymentUrl` (string): URL completa para usar en el WebView
- `referencia` (string): Número de referencia generado por MegaSoft

#### Errores

**401 Unauthorized:**

```json
{
  "message": "User not authenticated"
}
```

**500 Internal Server Error:**

```json
{
  "message": "Failed to create subscription payment order",
  "error": "User not found"
}
```

#### Lógica de Negocio

- El monto de la suscripción está hardcodeado a **50** en el backend
- Todos los datos del usuario (nombre, documento, tipo) se extraen automáticamente del usuario autenticado
- Al confirmar el pago como aprobado, el usuario será marcado como `isPlusUser = true`

---

## Endpoint: Obtener Monto de Suscripción

### GET `/api/megasoft/subscription-amount`

Retorna el monto actual de la suscripción Plus. Este endpoint no requiere autenticación ya que solo retorna información pública de precios.

#### Request

**Headers:**

```
Content-Type: application/json
```

**Nota:** No se requiere autenticación para este endpoint.

#### Respuesta Exitosa

**Status Code:** `200 OK`

```json
{
  "amount": 50
}
```

**Campos:**

- `amount` (number): Monto de la suscripción en la moneda por defecto

#### Errores

**500 Internal Server Error:**

```json
{
  "message": "Failed to get subscription amount",
  "error": "Error message"
}
```

#### Ejemplo de Uso en React Native

```typescript
const getSubscriptionAmount = async () => {
  try {
    const response = await fetch(
      "https://your-api-domain.com/api/megasoft/subscription-amount",
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log(`Subscription amount: ${data.amount}`);
    return data.amount;
  } catch (error) {
    console.error("Error getting subscription amount:", error);
    return null;
  }
};
```

---

## Flujo Completo de Pago de Suscripción

1. **Frontend**: Usuario solicita suscribirse a Plus
2. **Frontend**: Opcionalmente, llama a `GET /api/megasoft/subscription-amount` para obtener el monto
3. **Frontend**: Llama a `POST /api/megasoft/subscription-payment-order` (sin body o con body vacío)
4. **Backend**: Genera orden de pago con MegaSoft usando monto hardcodeado (50) y retorna `paymentUrl` y `referencia`
5. **Frontend**: Muestra `paymentUrl` en WebView
6. **Usuario**: Completa el pago en el WebView de MegaSoft
7. **Frontend**: Después de que el usuario cierra el WebView, llama a `POST /api/megasoft/payment/confirm` con `control` (referencia) y sin `purchaseId` (o con `purchaseId: null`)
8. **Backend**: Consulta el estado real usando QueryStatus (única fuente de verdad)
9. **Backend**: Si el pago es aprobado, actualiza `isPlusUser = true` en el usuario
10. **Frontend**: Muestra el resultado al usuario

**⚠️ IMPORTANTE**:

- El monto de la suscripción está hardcodeado a 50 en el backend
- Para suscripciones, el campo `purchaseId` en el endpoint de confirmación es opcional
- Nunca confíes en el redirect del WebView. Solo el endpoint de confirmación es la fuente de verdad

---

## Changelog

- **2024-12-XX**: Endpoint creado para generar órdenes de pago con MegaSoft
- **2024-12-XX**: Endpoint de confirmación agregado usando QueryStatus (única fuente de verdad)
- **2024-12-XX**: Endpoint de suscripción agregado (`POST /api/megasoft/subscription-payment-order`)
- **2024-12-XX**: Endpoint para obtener monto de suscripción agregado (`GET /api/megasoft/subscription-amount`)
- **2024-12-XX**: Campo `purchaseId` en confirmación ahora es opcional para soportar suscripciones
