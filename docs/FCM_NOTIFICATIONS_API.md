# API: Sistema de Notificaciones FCM (Firebase Cloud Messaging)

## Descripción General

El backend implementa un sistema completo de notificaciones push usando Firebase Cloud Messaging (FCM). El sistema permite:

- Registrar múltiples tokens FCM por usuario
- Enviar notificaciones a usuarios específicos
- Enviar notificaciones a múltiples dispositivos
- Manejar automáticamente tokens inválidos/expirados
- Registrar historial de todas las notificaciones enviadas

**Importante:** El backend es el único responsable de enviar notificaciones. El frontend solo debe registrar tokens FCM.

---

## Endpoints Disponibles

### 1. Registrar/Actualizar Token FCM

**Endpoint:** `PUT /api/user/fcm-token`

**Descripción:** Registra o actualiza el token FCM del usuario autenticado. Si el token ya existe, se reactiva automáticamente. Permite múltiples tokens por usuario (múltiples dispositivos).

**Autenticación:** Requerida (JWT Bearer Token)

**Headers:**

```
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

**Request Body:**

```json
{
  "fcmToken": "string (requerido)",
  "platform": "ANDROID | IOS | WEB (opcional, default: ANDROID)"
}
```

**Ejemplo:**

```json
{
  "fcmToken": "dGhpcyBpcyB1biB0b2tlbiBkZSBlamVtcGxv",
  "platform": "ANDROID"
}
```

**Respuestas:**

**200 OK - Token registrado/actualizado exitosamente:**

```json
{
  "message": "FCM token registered/updated successfully",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "fcmToken": "dGhpcyBpcyB1biB0b2tlbiBkZSBlamVtcGxv"
    // ... otros campos del usuario
  }
}
```

**400 Bad Request - Error de validación:**

```json
{
  "message": "fcmToken is required and must be a string"
}
```

**401 Unauthorized - Usuario no autenticado:**

```json
{
  "message": "User not authenticated"
}
```

**Comportamiento:**

- Si el token ya existe para el usuario, se reactiva y actualiza `lastUsedAt`
- Si el token existe pero pertenece a otro usuario, se actualiza para el usuario actual
- Si el token no existe, se crea uno nuevo
- El campo `fcmToken` en el modelo `User` también se actualiza para compatibilidad

---

### 2. Eliminar/Desactivar Token FCM (Logout)

**Endpoint:** `DELETE /api/user/fcm-token`

**Descripción:** Desactiva el token FCM del usuario autenticado. Debe llamarse cuando el usuario hace logout para evitar que reciba notificaciones cuando no está autenticado.

**Autenticación:** Requerida (JWT Bearer Token)

**Headers:**

```
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

**Request Body (Opcional):**

```json
{
  "fcmToken": "string (opcional)"
}
```

**Ejemplo - Desactivar un token específico:**

```json
{
  "fcmToken": "dGhpcyBpcyB1biB0b2tlbiBkZSBlamVtcGxv"
}
```

**Ejemplo - Desactivar todos los tokens (sin body):**

```json
{}
```

o simplemente no enviar body.

**Respuestas:**

**200 OK - Token(s) desactivado(s) exitosamente:**

```json
{
  "message": "FCM token(s) deactivated successfully"
}
```

**401 Unauthorized - Usuario no autenticado:**

```json
{
  "message": "User not authenticated"
}
```

**Comportamiento:**

- Si se proporciona `fcmToken` en el body, solo se desactiva ese token específico
- Si NO se proporciona `fcmToken`, se desactivan TODOS los tokens del usuario
- El campo `fcmToken` en el modelo `User` se limpia (se establece en `null`)
- Los tokens desactivados no recibirán notificaciones hasta que se reactiven

**⚠️ Importante:** Este endpoint debe llamarse cuando el usuario hace logout para evitar que reciba notificaciones cuando no está autenticado.

---

### 2. Enviar Notificación a un Dispositivo Específico

**Endpoint:** `POST /api/notifications/device/:fcmToken`

**Descripción:** Envía una notificación a un token FCM específico. El token debe estar registrado en la base de datos.

**Autenticación:** Requerida (JWT Bearer Token)

**Headers:**

```
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

**URL Parameters:**

- `fcmToken` (string, requerido): Token FCM del dispositivo

**Request Body:**

```json
{
  "title": "string (requerido)",
  "body": "string (requerido)",
  "data": {
    "key1": "value1",
    "key2": "value2"
  } // (opcional) - Datos adicionales como key-value pairs (strings)
}
```

**Ejemplo:**

```json
{
  "title": "Nuevo pago recibido",
  "body": "Se ha registrado un pago de $50.00",
  "data": {
    "paymentId": "123",
    "amount": "50.00",
    "type": "PAYMENT_RECEIVED"
  }
}
```

**Respuestas:**

**200 OK - Notificación enviada exitosamente:**

```json
{
  "success": true,
  "response": {
    "success": true,
    "messageId": "projects/xxx/messages/0:1234567890"
  }
}
```

**400 Bad Request - Error de validación o token inválido:**

```json
{
  "success": false,
  "error": "FCM token not found in database"
}
```

**500 Internal Server Error:**

```json
{
  "error": "Firebase Admin is not initialized"
}
```

---

### 3. Enviar Notificación a Múltiples Dispositivos

**Endpoint:** `POST /api/notifications/devices`

**Descripción:** Envía una notificación a múltiples tokens FCM a la vez.

**Autenticación:** Requerida (JWT Bearer Token)

**Headers:**

```
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

**Request Body:**

```json
{
  "fcmTokens": ["token1", "token2", "token3"], // Array de tokens (requerido)
  "title": "string (requerido)",
  "body": "string (requerido)",
  "data": {
    "key": "value"
  } // (opcional)
}
```

**Ejemplo:**

```json
{
  "fcmTokens": ["token-device-1", "token-device-2", "token-device-3"],
  "title": "Mantenimiento programado",
  "body": "El sistema estará en mantenimiento el día de mañana",
  "data": {
    "maintenanceDate": "2024-01-15",
    "duration": "2 hours"
  }
}
```

**Respuestas:**

**200 OK:**

```json
{
  "success": true,
  "response": {
    "total": 3,
    "successful": 2,
    "failed": 1,
    "results": [
      {
        "token": "token-device-1",
        "success": true,
        "messageId": "projects/xxx/messages/0:123"
      },
      {
        "token": "token-device-2",
        "success": true,
        "messageId": "projects/xxx/messages/0:456"
      },
      {
        "token": "token-device-3",
        "success": false,
        "error": "messaging/invalid-registration-token"
      }
    ]
  }
}
```

---

### 4. Enviar Notificación a un Usuario

**Endpoint:** `POST /api/notifications/user/:userId`

**Descripción:** Envía una notificación a todos los dispositivos activos (tokens) de un usuario específico.

**Autenticación:** Requerida (JWT Bearer Token)

**Headers:**

```
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

**URL Parameters:**

- `userId` (number, requerido): ID del usuario

**Request Body:**

```json
{
  "title": "string (requerido)",
  "body": "string (requerido)",
  "data": {
    "key": "value"
  } // (opcional)
}
```

**Ejemplo:**

```json
{
  "title": "Recordatorio de pago",
  "body": "Tu pago vence mañana",
  "data": {
    "paymentId": "456",
    "dueDate": "2024-01-16"
  }
}
```

**Respuestas:**

**200 OK:**

```json
{
  "success": true,
  "response": {
    "total": 2,
    "successful": 2,
    "failed": 0,
    "results": [
      {
        "token": "token-device-1",
        "success": true,
        "messageId": "projects/xxx/messages/0:123"
      },
      {
        "token": "token-device-2",
        "success": true,
        "messageId": "projects/xxx/messages/0:456"
      }
    ]
  }
}
```

**Si el usuario no tiene tokens activos:**

```json
{
  "success": true,
  "response": {
    "total": 0,
    "successful": 0,
    "failed": 0,
    "results": []
  }
}
```

---

### 5. Enviar Notificación a un Tenant

**Endpoint:** `POST /api/notifications/tenant/:tenantId`

**Descripción:** Envía una notificación a todos los dispositivos activos de todos los usuarios de un tenant específico.

**Autenticación:** Requerida (JWT Bearer Token)

**Headers:**

```
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

**URL Parameters:**

- `tenantId` (number, requerido): ID del tenant

**Request Body:**

```json
{
  "title": "string (requerido)",
  "body": "string (requerido)",
  "data": {
    "key": "value"
  } // (opcional)
}
```

**Ejemplo:**

```json
{
  "title": "Nueva funcionalidad disponible",
  "body": "Hemos agregado nuevas características a la plataforma",
  "data": {
    "feature": "Nueva interfaz",
    "version": "2.0.0"
  }
}
```

**Respuestas:**

Similar a `sendToUser`, pero con todos los tokens activos del tenant.

---

## Flujo de Trabajo Recomendado

### 1. Registro Inicial del Token

Cuando el usuario inicia sesión o la app se abre:

```typescript
// Obtener el token FCM del dispositivo
const fcmToken = await messaging.getToken();

// Registrar el token en el backend
await fetch("/api/user/fcm-token", {
  method: "PUT",
  headers: {
    Authorization: `Bearer ${jwtToken}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    fcmToken: fcmToken,
    platform: "ANDROID", // o 'IOS' o 'WEB'
  }),
});
```

### 2. Eliminar Token al Logout

Cuando el usuario hace logout, debes desactivar el token FCM:

```typescript
// Al hacer logout
await fetch("/api/user/fcm-token", {
  method: "DELETE",
  headers: {
    Authorization: `Bearer ${jwtToken}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    fcmToken: fcmToken, // Opcional: si no se envía, se desactivan todos los tokens
  }),
});
```

### 3. Actualizar Token cuando Cambia

Firebase puede generar nuevos tokens. Debes actualizarlos:

```typescript
// Escuchar cambios en el token
messaging.onTokenRefresh(async (newToken) => {
  await fetch("/api/user/fcm-token", {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${jwtToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      fcmToken: newToken,
      platform: "ANDROID",
    }),
  });
});
```

### 4. Manejar Notificaciones Recibidas

```typescript
// Escuchar notificaciones cuando la app está en foreground
messaging.onMessage((payload) => {
  console.log("Message received:", payload);

  // Mostrar notificación local
  // payload.notification contiene title y body
  // payload.data contiene los datos adicionales
});

// Manejar notificaciones cuando la app está en background
// Se maneja automáticamente por el service worker
```

---

## Estructura de Datos

### UserFcmToken

Cada token FCM registrado tiene la siguiente estructura:

```typescript
interface UserFcmToken {
  id: number;
  userId: number;
  token: string; // Token FCM único
  platform: "ANDROID" | "IOS" | "WEB";
  isActive: boolean; // Si el token está activo
  lastUsedAt?: Date; // Última vez que se usó el token
  registeredAt: Date; // Fecha de registro
  createdAt: Date;
  updatedAt: Date;
}
```

### Notification

Cada notificación enviada se registra en la base de datos:

```typescript
interface Notification {
  id: number;
  userId: number;
  title: string;
  body: string;
  data?: Record<string, any>; // Datos adicionales
  status: "PENDING" | "SENT" | "FAILED" | "DELIVERED";
  sentAt?: Date;
  readAt?: Date;
  fcmTokenId?: number; // Token usado para enviar
  errorMessage?: string; // Mensaje de error si falló
  errorCode?: string; // Código de error de FCM
  notificationType?: string; // Tipo de notificación
  metadata?: Record<string, any>; // Metadata adicional
  createdAt: Date;
  updatedAt: Date;
}
```

---

## Manejo de Tokens Inválidos

El backend maneja automáticamente tokens inválidos o expirados:

### Códigos de Error de Firebase

Cuando Firebase retorna un error, el backend:

1. **Detecta el error:**
   - `messaging/invalid-registration-token`
   - `messaging/registration-token-not-registered`
   - `messaging/invalid-argument`

2. **Desactiva el token automáticamente:**
   - Marca `isActive = false` en la base de datos
   - Registra el error en la notificación

3. **Registra el error:**
   - Crea un registro de `Notification` con `status = FAILED`
   - Guarda `errorMessage` y `errorCode`

### Recomendación para el Frontend

Si recibes un error al enviar una notificación, el frontend debe:

1. Solicitar un nuevo token FCM
2. Registrar el nuevo token usando `PUT /api/user/fcm-token`

---

## Ejemplos de Uso

### React Native (Expo)

```typescript
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";

// Configurar notificaciones
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

// Registrar token
async function registerForPushNotificationsAsync() {
  let token;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "default",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#FF231F7C",
    });
  }

  if (Device.isDevice) {
    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== "granted") {
      alert("Failed to get push token for push notification!");
      return;
    }
    token = (
      await Notifications.getExpoPushTokenAsync({
        projectId: Constants.expoConfig?.extra?.eas?.projectId,
      })
    ).data;
  } else {
    alert("Must use physical device for Push Notifications");
  }

  // Registrar token en el backend
  await fetch("https://api.example.com/api/user/fcm-token", {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${jwtToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      fcmToken: token,
      platform: Platform.OS === "ios" ? "IOS" : "ANDROID",
    }),
  });

  return token;
}

// Escuchar notificaciones
Notifications.addNotificationReceivedListener((notification) => {
  console.log("Notification received:", notification);
});

Notifications.addNotificationResponseReceivedListener((response) => {
  console.log("Notification response:", response);
});
```

### React Native (Firebase)

```typescript
import messaging from "@react-native-firebase/messaging";

// Solicitar permisos
async function requestUserPermission() {
  const authStatus = await messaging().requestPermission();
  const enabled =
    authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
    authStatus === messaging.AuthorizationStatus.PROVISIONAL;

  if (enabled) {
    console.log("Authorization status:", authStatus);
  }
}

// Obtener token
async function getFCMToken() {
  const token = await messaging().getToken();
  console.log("FCM Token:", token);

  // Registrar en el backend
  await fetch("https://api.example.com/api/user/fcm-token", {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${jwtToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      fcmToken: token,
      platform: Platform.OS === "ios" ? "IOS" : "ANDROID",
    }),
  });

  return token;
}

// Escuchar cambios en el token
messaging().onTokenRefresh(async (token) => {
  await fetch("https://api.example.com/api/user/fcm-token", {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${jwtToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      fcmToken: token,
      platform: Platform.OS === "ios" ? "IOS" : "ANDROID",
    }),
  });
});

// Manejar notificaciones en foreground
messaging().onMessage(async (remoteMessage) => {
  console.log("A new FCM message arrived!", JSON.stringify(remoteMessage));
  // Mostrar notificación local
});

// Manejar notificaciones en background
messaging().setBackgroundMessageHandler(async (remoteMessage) => {
  console.log("Message handled in the background!", remoteMessage);
});
```

### Web (Firebase)

```typescript
import { getMessaging, getToken, onMessage } from "firebase/messaging";
import { initializeApp } from "firebase/app";

// Inicializar Firebase
const firebaseConfig = {
  // Tu configuración
};
const app = initializeApp(firebaseConfig);
const messaging = getMessaging(app);

// Solicitar permisos y obtener token
async function requestPermission() {
  const permission = await Notification.requestPermission();
  if (permission === "granted") {
    const token = await getToken(messaging, {
      vapidKey: "YOUR_VAPID_KEY",
    });

    // Registrar en el backend
    await fetch("https://api.example.com/api/user/fcm-token", {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${jwtToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        fcmToken: token,
        platform: "WEB",
      }),
    });

    return token;
  }
}

// Escuchar mensajes en foreground
onMessage(messaging, (payload) => {
  console.log("Message received:", payload);
  // Mostrar notificación
  new Notification(payload.notification?.title || "", {
    body: payload.notification?.body,
    icon: "/icon.png",
  });
});
```

---

## Tipos TypeScript

```typescript
// Tipos para usar en el frontend
export enum FcmPlatform {
  ANDROID = "ANDROID",
  IOS = "IOS",
  WEB = "WEB",
}

export interface RegisterFcmTokenRequest {
  fcmToken: string;
  platform?: FcmPlatform;
}

export interface RegisterFcmTokenResponse {
  message: string;
  user: {
    id: number;
    email: string;
    fcmToken: string;
    // ... otros campos
  };
}

export interface SendNotificationRequest {
  title: string;
  body: string;
  data?: Record<string, string>;
}

export interface SendNotificationResponse {
  success: boolean;
  response?: {
    success: boolean;
    messageId?: string;
    error?: string;
  };
}

export interface SendToMultipleDevicesResponse {
  success: boolean;
  response: {
    total: number;
    successful: number;
    failed: number;
    results: Array<{
      token: string;
      success: boolean;
      messageId?: string;
      error?: string;
    }>;
  };
}
```

---

## Mejores Prácticas

### 1. Registro de Tokens

- ✅ Registrar el token inmediatamente después del login
- ✅ Actualizar el token cuando cambie (usar `onTokenRefresh`)
- ✅ Registrar el token cada vez que la app se abre (por si cambió)
- ✅ **Eliminar/desactivar el token cuando el usuario hace logout** ⚠️
- ✅ Incluir `platform` cuando sea posible

### 2. Manejo de Permisos

- ✅ Solicitar permisos de notificaciones al usuario
- ✅ Manejar casos donde el usuario deniega permisos
- ✅ Explicar al usuario por qué se necesitan las notificaciones

### 3. Manejo de Errores

- ✅ Si el registro del token falla, reintentar después de unos segundos
- ✅ Si recibes un error de token inválido, solicitar un nuevo token
- ✅ No mostrar errores técnicos al usuario, solo mensajes amigables

### 4. Testing

- ✅ Probar en dispositivos físicos (las notificaciones no funcionan bien en emuladores)
- ✅ Probar en diferentes plataformas (Android, iOS, Web)
- ✅ Probar cuando la app está en foreground y background

---

## Notas Importantes

1. **Múltiples Tokens por Usuario:** Un usuario puede tener múltiples tokens (múltiples dispositivos). El backend envía notificaciones a todos los tokens activos del usuario.

2. **Tokens Inválidos:** El backend desactiva automáticamente tokens inválidos. El frontend debe registrar nuevos tokens cuando sea necesario.

3. **Backend Único Responsable:** Solo el backend envía notificaciones. El frontend NO debe enviar notificaciones directamente a Firebase.

4. **No usar Topics:** El sistema NO usa Firebase Topics para notificaciones de negocio. Todas las notificaciones se envían directamente a tokens.

5. **Historial:** Todas las notificaciones se registran en la base de datos con su estado (PENDING, SENT, FAILED).

---

## Soporte

Para más información o problemas, contactar al equipo de backend.

**Última actualización:** Enero 2025
