# Verificar Estado de Pago - Endpoint Rápido

## Endpoint: Verificar Payment Order Localmente

### POST `/api/megasoft/payment-order/verify`

Verifica el estado del pago **localmente** desde la base de datos. No consulta MegaSoft, solo verifica el estado guardado en nuestro sistema.

---

## Request

**Headers:**

```
Authorization: Bearer {token}
Content-Type: application/json
```

**Body:**

```json
{
  "control": "1766430801746309091",
  "purchaseId": 123
}
```

**Campos:**

- `control` (string, **requerido**): Número de control/referencia del pago
- `purchaseId` (number, opcional): ID de la compra (para validar que coincida)

---

## Response

### ✅ Éxito (200 OK)

```json
{
  "control": "1766430801746309091",
  "purchaseId": 123,
  "approved": true,
  "status": "APPROVED",
  "createdAt": "2025-12-22T14:30:00.000Z",
  "updatedAt": "2025-12-22T14:35:00.000Z"
}
```

**Campos:**

- `approved` (boolean): **`true` si el pago fue aprobado, `false` en caso contrario**
- `status` (string): Estado del PaymentOrder (`PENDING`, `APPROVED`, `REJECTED`, `CANCELLED`)
- `control`: Número de control
- `purchaseId`: ID de la compra asociada
- `createdAt`, `updatedAt`: Fechas de creación y actualización

### ❌ Errores

**400 Bad Request:**

```json
{
  "message": "Control (referencia) is required"
}
```

**401 Unauthorized:**

```json
{
  "message": "User not authenticated"
}
```

**404 Not Found:**

```json
{
  "message": "Payment order not found",
  "control": "1766430801746309091",
  "approved": false
}
```

**400 Bad Request (Purchase ID no coincide):**

```json
{
  "message": "Purchase ID does not match the payment order",
  "control": "1766430801746309091",
  "providedPurchaseId": 123,
  "paymentOrderPurchaseId": 456,
  "approved": false
}
```

---

## Ejemplo de Uso

### React Native / JavaScript

```typescript
const verifyPaymentOrder = async (control: string, purchaseId?: number) => {
  try {
    const response = await fetch(
      "https://your-api-domain.com/api/megasoft/payment-order/verify",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          control: control,
          purchaseId: purchaseId, // Opcional
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    if (data.approved) {
      console.log("✅ Pago aprobado");
    } else {
      console.log("⏳ Pago pendiente o rechazado");
    }

    return data.approved; // true o false
  } catch (error) {
    console.error("Error verifying payment:", error);
    return false;
  }
};

// Uso
const isApproved = await verifyPaymentOrder("1766430801746309091", 123);
if (isApproved) {
  // Pago confirmado, proceder con la lógica de negocio
}
```

---

## ⚠️ Notas Importantes

1. **Verificación Local**: Este endpoint solo verifica el estado guardado en nuestra base de datos. No consulta MegaSoft.

2. **Para confirmación real**: Si necesitas la confirmación más reciente desde MegaSoft, usa:
   - `POST /api/megasoft/payment/confirm` (consulta MegaSoft)

3. **Campo `approved`**:
   - `true` = Pago aprobado (`status: "APPROVED"`)
   - `false` = Pago pendiente, rechazado o cancelado

4. **Seguridad**: El endpoint valida que el PaymentOrder pertenezca al usuario autenticado.

---

## Flujo Recomendado

1. Usuario completa el pago en el WebView
2. Frontend llama a `POST /api/megasoft/payment/confirm` para confirmar con MegaSoft
3. Backend actualiza el PaymentOrder a `APPROVED` si el pago fue exitoso
4. Frontend puede llamar a `POST /api/megasoft/payment-order/verify` para verificar rápidamente el estado local
5. Si `approved: true`, proceder con la lógica de negocio
