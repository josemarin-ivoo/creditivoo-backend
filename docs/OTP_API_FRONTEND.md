# OTP API - Documentación para Frontend

## 🔑 Autenticación

Todos los endpoints requieren una **API Key pública** en el header:

```
x-api-key: tu-public-api-key
```

## 📍 Base URL

```
http://localhost:3000/api/otp
```

---

## 🚀 Endpoints

### 1. Enviar OTP

**POST** `/api/otp/send`

Envía un código OTP de 6 dígitos al email del usuario. Funciona para usuarios registrados y no registrados.

**Request:**
```json
{
  "email": "usuario@example.com"
}
```

**Response 200 (Success):**
```json
{
  "message": "OTP code sent successfully to your email",
  "expiresAt": "2024-11-24T21:30:00.000Z",
  "expiresInSeconds": 600,
  "cooldownSeconds": 60,
  "canResendAt": "2024-11-24T21:21:00.000Z"
}
```

**Response 429 (Cooldown activo):**
```json
{
  "message": "Please wait 45 seconds before requesting a new OTP code.",
  "error": "Cooldown active",
  "cooldownSeconds": 45,
  "canResendAt": "2024-11-24T21:21:45.000Z"
}
```

**Response 500 (Error):**
```json
{
  "message": "Failed to send OTP",
  "error": "Error message"
}
```

---

### 2. Verificar OTP

**POST** `/api/otp/verify`

Verifica el código OTP ingresado por el usuario.

**Request:**
```json
{
  "email": "usuario@example.com",
  "otpCode": "123456"
}
```

**Response 200 (Verificado):**
```json
{
  "message": "OTP code verified successfully",
  "verified": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." // JWT token para autenticación
}
```

**Response 400 (Código inválido):**
```json
{
  "message": "Invalid OTP code. 4 attempt(s) remaining.",
  "verified": false,
  "expiresAt": "2024-11-24T21:30:00.000Z",
  "expiresInSeconds": 450
}
```

**Response 400 (OTP expirado):**
```json
{
  "message": "OTP code has expired. Please request a new one.",
  "verified": false
}
```

---

### 3. Reenviar OTP

**POST** `/api/otp/resend`

Reenvía un nuevo código OTP al email del usuario.

**Request:**
```json
{
  "email": "usuario@example.com"
}
```

**Response:** Igual que `/send`

---

### 4. Verificar Estado del OTP

**GET** `/api/otp/status/:email`

Verifica si hay un OTP válido para el email.

**Response 200:**
```json
{
  "isValid": true,
  "message": "OTP is valid"
}
```

---

## 📊 Flujos de Uso

### Flujo 1: Usuario Nuevo (No Registrado)

1. Usuario ingresa su email
2. Frontend llama a `POST /api/otp/send`
3. Usuario recibe email con código OTP
4. Usuario ingresa código
5. Frontend llama a `POST /api/otp/verify`
6. Si es válido, **recibe un token JWT** que debe guardar
7. Usar el token para autenticar requests posteriores (ej: completar registro, KYC)

### Flujo 2: Usuario Registrado

1. Usuario ingresa su email
2. Frontend llama a `POST /api/otp/send`
3. Usuario recibe email con código OTP
4. Usuario ingresa código
5. Frontend llama a `POST /api/otp/verify`
6. Si es válido, **recibe un token JWT** que debe guardar
7. Usar el token para autenticar requests posteriores (ej: KYC, acceso a recursos protegidos)

---

## ⏱️ Manejo de Tiempos

### Expiración del OTP
- **Duración:** 10 minutos (600 segundos)
- **Campo:** `expiresInSeconds` - segundos restantes hasta expiración
- **Uso:** Mostrar countdown al usuario

### Cooldown entre Solicitudes
- **Duración:** 60 segundos
- **Campo:** `cooldownSeconds` - segundos restantes de cooldown
- **Campo:** `canResendAt` - fecha/hora cuando puede solicitar otro OTP
- **Uso:** Deshabilitar botón de "Reenviar" hasta que pase el cooldown

---

## 🎨 Ejemplo de Implementación Frontend

### React/TypeScript Example

```typescript
// Configuración
const API_BASE_URL = 'http://localhost:3000/api/otp';
const API_KEY = 'tu-public-api-key';

// Tipos
interface SendOTPResponse {
  message: string;
  expiresAt: string;
  expiresInSeconds: number;
  cooldownSeconds: number;
  canResendAt: string;
}

interface VerifyOTPResponse {
  message: string;
  verified: boolean;
  token?: string; // JWT token (solo cuando verified es true)
  expiresAt?: string;
  expiresInSeconds?: number;
}

// Función para enviar OTP
async function sendOTP(email: string): Promise<SendOTPResponse> {
  const response = await fetch(`${API_BASE_URL}/send`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY,
    },
    body: JSON.stringify({ email }),
  });

  if (response.status === 429) {
    // Cooldown activo
    const data = await response.json();
    throw new Error(`Cooldown: ${data.cooldownSeconds}s restantes`);
  }

  if (!response.ok) {
    throw new Error('Error al enviar OTP');
  }

  return response.json();
}

// Función para verificar OTP
async function verifyOTP(
  email: string,
  otpCode: string
): Promise<VerifyOTPResponse> {
  const response = await fetch(`${API_BASE_URL}/verify`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY,
    },
    body: JSON.stringify({ email, otpCode }),
  });

  if (!response.ok) {
    throw new Error('Error al verificar OTP');
  }

  return response.json();
}

// Hook de React para manejar OTP
function useOTP(email: string) {
  const [otpSent, setOtpSent] = useState(false);
  const [expiresIn, setExpiresIn] = useState(0);
  const [canResendAt, setCanResendAt] = useState<Date | null>(null);
  const [loading, setLoading] = useState(false);

  const send = async () => {
    setLoading(true);
    try {
      const result = await sendOTP(email);
      setOtpSent(true);
      setExpiresIn(result.expiresInSeconds);
      setCanResendAt(new Date(result.canResendAt));
      
      // Countdown de expiración
      const interval = setInterval(() => {
        setExpiresIn((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const verify = async (otpCode: string) => {
    setLoading(true);
    try {
      const result = await verifyOTP(email, otpCode);
      if (result.verified && result.token) {
        // Guardar token para autenticación posterior
        localStorage.setItem('authToken', result.token);
        return { success: true, token: result.token };
      }
      return { success: false, message: result.message };
    } catch (error) {
      console.error(error);
      return { success: false, message: 'Error al verificar OTP' };
    } finally {
      setLoading(false);
    }
  };

  const canResend = canResendAt ? new Date() >= canResendAt : true;

  return { send, verify, otpSent, expiresIn, canResend, loading };
}
```

---

## ⚠️ Manejo de Errores

### Códigos de Estado HTTP

- **200:** Operación exitosa
- **400:** Solicitud inválida (email inválido, código incorrecto, etc.)
- **429:** Cooldown activo (demasiadas solicitudes)
- **500:** Error del servidor

### Errores Comunes

1. **Cooldown activo:** Esperar el tiempo indicado en `cooldownSeconds`
2. **OTP expirado:** Solicitar un nuevo OTP
3. **Código inválido:** Verificar que el código sea de 6 dígitos
4. **Máximo de intentos:** Se permiten 5 intentos antes de bloquear

---

## 📝 Notas Importantes

1. **Usuarios no registrados:** El sistema crea automáticamente un usuario DRAFT con solo el email
2. **Formato del código:** El OTP es siempre de 6 dígitos numéricos
3. **Expiración:** El OTP expira después de 10 minutos
4. **Cooldown:** No se puede solicitar un nuevo OTP hasta que pasen 60 segundos
5. **Intentos:** Máximo 5 intentos de verificación antes de que se bloquee el OTP
6. **Token de autenticación:** Después de verificar el OTP exitosamente, recibirás un token JWT que debes guardar y usar en el header `Authorization: Bearer <token>` para requests autenticados (ej: KYC)

---

## 🔐 Seguridad

- Todos los endpoints requieren API Key pública
- El OTP solo es válido por 10 minutos
- Máximo 5 intentos de verificación
- Cooldown de 60 segundos entre solicitudes
- El OTP se invalida después de ser usado exitosamente

