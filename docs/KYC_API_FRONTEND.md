# 📋 Documentación KYC API - Frontend

Esta documentación explica cómo integrar la verificación KYC (Know Your Customer) usando Didit en tu aplicación frontend.

---

## 📖 Índice

- [Introducción](#introducción)
- [Requisitos Previos](#requisitos-previos)
- [Endpoints Disponibles](#endpoints-disponibles)
- [Flujo Completo](#flujo-completo)
- [Ejemplos de Código](#ejemplos-de-código)
- [Integración WebView (iOS/Android)](#integración-webview-iosandroid)
- [Manejo de Errores](#manejo-de-errores)
- [Estados de Verificación](#estados-de-verificación)

---

## 🎯 Introducción

El sistema de KYC permite verificar la identidad de los usuarios mediante Didit. El proceso funciona así:

1. **Crear sesión**: El usuario autenticado solicita crear una sesión de verificación KYC
2. **Abrir WebView**: Se recibe una URL que debe abrirse en un WebView
3. **Completar verificación**: El usuario completa el proceso de verificación en el WebView
4. **Verificar estado**: El frontend puede consultar el estado de la verificación

---

## ✅ Requisitos Previos

1. **Usuario autenticado**: El usuario debe tener un token JWT válido (obtenido después de verificar OTP)
2. **Token en headers**: Todas las requests deben incluir el token en el header `Authorization: Bearer <token>`
3. **User ID**: Necesitas el `userId` del usuario autenticado

---

## 🔌 Endpoints Disponibles

### 1. Crear Sesión de Verificación KYC

**POST** `/api/kyc/create-session`

Crea una nueva sesión de verificación KYC y retorna la URL que debe abrirse en un WebView.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request:**
```json
{
  "email": "usuario@example.com",  // Opcional - sobrescribe el email del usuario autenticado
  "phone": "+1234567890"            // Opcional - sobrescribe el teléfono del usuario autenticado
}
```

**Nota importante:** 
- El `userId` se obtiene automáticamente del token JWT (no es necesario enviarlo)
- El body puede estar **vacío** `{}` o incluso omitirse completamente
- Si no se envía `email` o `phone`, se usarán los valores del usuario autenticado
- Si se envían `email` o `phone`, sobrescribirán los valores del usuario autenticado

**Response 200:**
```json
{
  "message": "KYC verification session created successfully",
  "sessionId": "session_abc123xyz",
  "verificationUrl": "https://verification.didit.me/...",
  "expiresAt": "2024-11-24T22:00:00.000Z"
}
```

**Response 400:**
```json
{
  "message": "User is already KYC verified"
}
```

**Response 500:**
```json
{
  "message": "Failed to create KYC session",
  "error": "Error details"
}
```

---

### 2. Verificar Estado de KYC

**GET** `/api/kyc/status`

Consulta el estado actual de la verificación KYC del usuario autenticado.

**Headers:**
```
Authorization: Bearer <token>
```

**Nota:** El `userId` se obtiene automáticamente del token JWT. No es necesario enviarlo en la URL.

**Response 200:**
```json
{
  "message": "KYC status retrieved successfully",
  "isVerified": true,
  "status": "completed",
  "decision": "approved",
  "decisionReason": "All checks passed"
}
```

**Response 404:**
```json
{
  "message": "No KYC verification found for this user",
  "isVerified": false,
  "status": "not_started"
}
```

**Posibles valores de `status`:**
- `not_started`: No se ha iniciado la verificación
- `pending`: Verificación en proceso
- `completed`: Verificación completada
- `failed`: Verificación fallida
- `expired`: Sesión expirada

**Posibles valores de `decision`:**
- `approved`: Aprobado
- `rejected`: Rechazado
- `pending`: Pendiente de revisión
- `manual_review`: Requiere revisión manual

---

### 3. Obtener Todas las Verificaciones KYC

**GET** `/api/kyc`

Obtiene una lista paginada de todas las verificaciones KYC (útil para administradores).

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `page` (opcional): Número de página (default: 1)
- `pageSize` (opcional): Tamaño de página (default: 50)
- `status` (opcional): Filtrar por estado
- `isVerified` (opcional): Filtrar por verificado (true/false)

**Response 200:**
```json
{
  "data": [
    {
      "id": 1,
      "userId": 123,
      "sessionId": "session_abc123",
      "status": "completed",
      "isVerified": true,
      "decision": "approved",
      "createdAt": "2024-11-24T20:00:00.000Z",
      "updatedAt": "2024-11-24T20:15:00.000Z",
      "user": {
        "id": 123,
        "email": "usuario@example.com",
        "name": "Juan"
      }
    }
  ],
  "total": 1,
  "page": 1,
  "pageSize": 50,
  "totalPages": 1
}
```

---

### 4. Obtener Verificación KYC por ID

**GET** `/api/kyc/:id`

Obtiene los detalles de una verificación KYC específica.

**Headers:**
```
Authorization: Bearer <token>
```

**Response 200:**
```json
{
  "id": 1,
  "userId": 123,
  "sessionId": "session_abc123",
  "status": "completed",
  "isVerified": true,
  "decision": "approved",
  "decisionReason": "All checks passed",
  "createdAt": "2024-11-24T20:00:00.000Z",
  "updatedAt": "2024-11-24T20:15:00.000Z",
  "user": {
    "id": 123,
    "email": "usuario@example.com",
    "name": "Juan"
  }
}
```

---

## 🔄 Flujo Completo

### Flujo Principal

```
1. Usuario autenticado (tiene token JWT)
   ↓
2. Frontend llama a POST /api/kyc/create-session
   ↓
3. Backend retorna verificationUrl
   ↓
4. Frontend abre verificationUrl en WebView
   ↓
5. Usuario completa verificación en WebView
   ↓
6. Didit envía webhook al backend (automático)
   ↓
7. Frontend consulta estado con GET /api/kyc/status/:userId
   ↓
8. Usuario ve resultado de verificación
```

### Flujo con Polling (Recomendado)

Si no quieres depender solo del webhook, puedes implementar polling:

```
1. Crear sesión → Obtener verificationUrl
2. Abrir WebView con verificationUrl
3. Cada 5-10 segundos, consultar GET /api/kyc/status/:userId
4. Cuando status === "completed", mostrar resultado
5. Detener polling
```

---

## 💻 Ejemplos de Código

### React/TypeScript Example

```typescript
// Configuración
const API_BASE_URL = 'http://localhost:3000/api/kyc';
const AUTH_TOKEN = localStorage.getItem('authToken'); // Token obtenido después de OTP

// Tipos
// userId se obtiene automáticamente del token JWT, no es necesario enviarlo
interface CreateKycSessionRequest {
  email?: string;  // Opcional - sobrescribe el email del usuario autenticado
  phone?: string;  // Opcional - sobrescribe el teléfono del usuario autenticado
}

interface CreateKycSessionResponse {
  message: string;
  sessionId: string;
  verificationUrl: string;
  expiresAt: string;
}

interface KycStatusResponse {
  message: string;
  isVerified: boolean;
  status: string;
  decision?: string;
  decisionReason?: string;
}

// Función para crear sesión KYC
async function createKycSession(
  email?: string,
  phone?: string
): Promise<CreateKycSessionResponse> {
  const response = await fetch(`${API_BASE_URL}/create-session`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${AUTH_TOKEN}`,
    },
    // Body puede estar vacío o contener email/phone opcionales
    body: JSON.stringify({ ...(email && { email }), ...(phone && { phone }) }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Error al crear sesión KYC');
  }

  return response.json();
}

// Función para verificar estado KYC
// userId se obtiene automáticamente del token JWT
async function checkKycStatus(): Promise<KycStatusResponse> {
  const response = await fetch(`${API_BASE_URL}/status`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${AUTH_TOKEN}`,
    },
  });

  if (response.status === 404) {
    return {
      message: 'No KYC verification found',
      isVerified: false,
      status: 'not_started',
    };
  }

  if (!response.ok) {
    throw new Error('Error al verificar estado KYC');
  }

  return response.json();
}

// Hook de React para manejar KYC
function useKyc() {
  const [verificationUrl, setVerificationUrl] = useState<string | null>(null);
  const [kycStatus, setKycStatus] = useState<KycStatusResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startVerification = async (email?: string, phone?: string) => {
    setLoading(true);
    setError(null);
    try {
      // userId se obtiene automáticamente del token JWT
      const result = await createKycSession(email, phone);
      setVerificationUrl(result.verificationUrl);
      return result;
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const checkStatus = async () => {
    try {
      // userId se obtiene automáticamente del token JWT
      const status = await checkKycStatus();
      setKycStatus(status);
      return status;
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  // Polling automático (opcional)
  useEffect(() => {
    if (!verificationUrl) return;

    const interval = setInterval(async () => {
      try {
        const status = await checkStatus();
        if (status.status === 'completed' || status.status === 'failed') {
          clearInterval(interval);
        }
      } catch (err) {
        console.error('Error checking KYC status:', err);
      }
    }, 5000); // Cada 5 segundos

    return () => clearInterval(interval);
  }, [verificationUrl]);

  return {
    startVerification,
    checkStatus,
    verificationUrl,
    kycStatus,
    loading,
    error,
  };
}

// Componente de ejemplo
function KycVerificationScreen() {
  // userId se obtiene automáticamente del token JWT para todos los endpoints
  const { startVerification, verificationUrl, kycStatus, loading, checkStatus } = useKyc();

  const handleStart = async () => {
    try {
      // Body opcional - puede estar vacío {} o contener email/phone para sobrescribir
      await startVerification(); // Usa email/phone del usuario autenticado
      // O si quieres sobrescribir:
      // await startVerification('nuevo@email.com', '+1234567890');
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const handleCheckStatus = async () => {
    try {
      // userId se obtiene automáticamente del token JWT
      await checkStatus();
    } catch (error) {
      console.error('Error:', error);
    }
  };

  return (
    <div>
      {!verificationUrl ? (
        <button onClick={handleStart} disabled={loading}>
          {loading ? 'Creando sesión...' : 'Iniciar Verificación KYC'}
        </button>
      ) : (
        <div>
          <p>Abriendo verificación...</p>
          {/* Aquí abrirías el WebView con verificationUrl */}
          <WebView url={verificationUrl} />
        </div>
      )}

      {kycStatus && (
        <div>
          <p>Estado: {kycStatus.status}</p>
          <p>Verificado: {kycStatus.isVerified ? 'Sí' : 'No'}</p>
          {kycStatus.decision && <p>Decisión: {kycStatus.decision}</p>}
        </div>
      )}
    </div>
  );
}
```

---

## 📱 Integración WebView (iOS/Android)

Una vez que recibas la `verificationUrl`, debes abrirla en un WebView dentro de tu aplicación móvil. Aquí están los ejemplos según la documentación oficial de Didit:

### React Native

```typescript
import React from 'react';
import { WebView } from 'react-native-webview';

const KycWebView = ({ verificationUrl }: { verificationUrl: string }) => {
  return (
    <WebView
      source={{ uri: verificationUrl }}
      // Configuración importante para Didit
      userAgent="Mozilla/5.0 (Linux; Android 10; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36"
      mediaPlaybackRequiresUserAction={false}
      allowsInlineMediaPlayback={true}
      domStorageEnabled={true}
      androidHardwareAccelerationDisabled={false}
      androidLayerType="hardware"
      // Manejar cuando la verificación se complete
      onNavigationStateChange={(navState) => {
        // Puedes detectar cuando el usuario regresa de la verificación
        // y consultar el estado con checkKycStatus
      }}
    />
  );
};
```

### iOS (Swift)

```swift
import UIKit
import WebKit

class KycViewController: UIViewController, WKNavigationDelegate {
  private var webView: WKWebView!

  override func viewDidLoad() {
    super.viewDidLoad()
    setupWebView()
  }

  private func setupWebView() {
    let configuration = WKWebViewConfiguration()
    configuration.allowsInlineMediaPlayback = true
    configuration.mediaTypesRequiringUserActionForPlayback = []

    webView = WKWebView(frame: view.bounds, configuration: configuration)
    webView.navigationDelegate = self
    webView.autoresizingMask = [.flexibleWidth, .flexibleHeight]

    view.addSubview(webView)

    webView.configuration.preferences.javaScriptEnabled = true
    webView.customUserAgent = "Mozilla/5.0 (Linux; Android 10; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36"

    if let url = URL(string: verificationUrl) {
      let request = URLRequest(url: url)
      webView.load(request)
    }
  }

  func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
    decisionHandler(.allow)
  }
}
```

### Android (Java)

```java
import android.os.Bundle;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.appcompat.app.AppCompatActivity;

public class KycActivity extends AppCompatActivity {
  @Override
  protected void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    setContentView(R.layout.activity_kyc);

    WebView webView = findViewById(R.id.webview);
    WebSettings webSettings = webView.getSettings();
    webSettings.setJavaScriptEnabled(true);
    webSettings.setMediaPlaybackRequiresUserGesture(false);

    webView.setWebChromeClient(new WebChromeClient());
    webView.setUserAgentString("Mozilla/5.0 (Linux; Android 10; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36");

    String verificationUrl = getIntent().getStringExtra("verificationUrl");
    webView.loadUrl(verificationUrl);
  }
}
```

**Notas importantes para WebView:**
- El `userAgent` debe ser el especificado (genérico móvil)
- `allowsInlineMediaPlayback` debe estar habilitado
- `mediaPlaybackRequiresUserAction` debe ser `false`
- `domStorageEnabled` debe estar habilitado en Android

---

## ⚠️ Manejo de Errores

### Códigos de Estado HTTP

- **200:** Operación exitosa
- **400:** Solicitud inválida (usuario ya verificado, datos faltantes, etc.)
- **401:** No autenticado (token inválido o expirado)
- **404:** Recurso no encontrado (usuario sin verificación KYC)
- **500:** Error del servidor

### Errores Comunes

1. **"User is already KYC verified"**
   - El usuario ya tiene una verificación KYC aprobada
   - Solución: Mostrar mensaje indicando que ya está verificado

2. **"User not found"**
   - El `userId` proporcionado no existe
   - Solución: Verificar que el usuario esté autenticado correctamente

3. **"Failed to create KYC session"**
   - Error al comunicarse con Didit o crear la sesión
   - Solución: Reintentar o contactar soporte

4. **Token expirado (401)**
   - El token JWT ha expirado
   - Solución: Solicitar nuevo token mediante OTP

---

## 📊 Estados de Verificación

### Estados del Proceso

| Estado | Descripción | Acción del Frontend |
|--------|-------------|---------------------|
| `not_started` | No se ha iniciado la verificación | Mostrar botón "Iniciar Verificación" |
| `pending` | Verificación en proceso | Mostrar WebView y mensaje "Verificación en curso" |
| `completed` | Verificación completada | Consultar `decision` para mostrar resultado |
| `failed` | Verificación fallida | Mostrar mensaje de error y opción de reintentar |
| `expired` | Sesión expirada | Mostrar mensaje y opción de crear nueva sesión |

### Decisiones de Verificación

| Decisión | Descripción | Acción del Frontend |
|----------|-------------|---------------------|
| `approved` | Verificación aprobada | Mostrar mensaje de éxito, habilitar funcionalidades |
| `rejected` | Verificación rechazada | Mostrar mensaje de rechazo y razón, opción de contactar soporte |
| `pending` | Pendiente de revisión | Mostrar mensaje "En revisión" |
| `manual_review` | Requiere revisión manual | Mostrar mensaje "Revisión manual en proceso" |

---

## 🔐 Seguridad

- **Autenticación requerida**: Todos los endpoints (excepto webhook) requieren token JWT válido
- **Token en headers**: Siempre incluir `Authorization: Bearer <token>` en las requests
- **Validación de usuario**: El backend valida que el `userId` corresponda al usuario autenticado
- **Webhooks seguros**: Los webhooks de Didit incluyen firma de seguridad (manejado por el backend)

---

## 📝 Notas Importantes

1. **Usuario debe estar autenticado**: El token JWT se obtiene después de verificar el OTP
2. **Una verificación por usuario**: Si el usuario ya tiene una verificación aprobada, no puede crear otra
3. **WebView requerido**: La verificación debe completarse en un WebView dentro de la app (no en navegador externo)
4. **Polling recomendado**: Implementa polling para verificar el estado después de abrir el WebView
5. **Manejo de callbacks**: El backend recibe automáticamente el resultado vía webhook, pero el frontend debe consultar el estado
6. **Expiración de sesión**: Las sesiones pueden expirar, en ese caso crear una nueva sesión

---

## 🚀 Flujo Recomendado de Implementación

1. **Usuario completa OTP** → Obtiene token JWT
2. **Usuario inicia KYC** → Frontend llama a `POST /api/kyc/create-session`
3. **Frontend recibe `verificationUrl`** → Abre WebView con esa URL
4. **Usuario completa verificación en WebView**
5. **Frontend implementa polling** → Cada 5-10 segundos llama a `GET /api/kyc/status/:userId`
6. **Cuando `status === "completed"`** → Mostrar resultado según `decision`
7. **Si `decision === "approved"`** → Habilitar funcionalidades que requieren KYC

---

## 📚 Referencias

- [Documentación Didit - Crear Sesión](https://docs.didit.me/reference/create-session-verification-sessions)
- [Documentación Didit - iOS/Android Integration](https://docs.didit.me/reference/ios-android)
- [Documentación OTP API](./OTP_API_FRONTEND.md) - Para obtener el token de autenticación

---

**¿Preguntas?** Contacta al equipo de backend para soporte adicional.

