# Password Reset OTP API - Documentación para Frontend

## 🔑 Autenticación

Los endpoints de password reset OTP **NO requieren** autenticación (el usuario olvidó su contraseña). Solo requieren una **API Key pública** en el header:

```
x-api-key: tu-public-api-key
```

**Nota:** Estos endpoints son diferentes de los endpoints de OTP normales (`/api/otp/*`). Los endpoints de password reset están en `/api/auth/*`.

---

## 📍 Base URL

```
http://localhost:3000/api/auth
```

---

## 🚀 Endpoints

### 1. Solicitar Password Reset con OTP

**POST** `/api/auth/forgot-password-otp`

Envía un código OTP de 6 dígitos al email del usuario para restablecer su contraseña. Solo funciona para usuarios **registrados** (el usuario debe existir en el sistema).

**Headers:**

```
x-api-key: tu-public-api-key
Content-Type: application/json
```

**Request:**

```json
{
  "email": "usuario@example.com"
}
```

**Response 200 (Success):**

```json
{
  "message": "Si existe una cuenta con ese correo, se ha enviado un código de restablecimiento.",
  "expiresAt": "2024-11-24T21:30:00.000Z",
  "expiresInSeconds": 600,
  "cooldownSeconds": 60,
  "canResendAt": "2024-11-24T21:21:00.000Z"
}
```

**Response 429 (Cooldown activo):**

```json
{
  "error": "Por favor, espera 45 segundos antes de solicitar un nuevo código."
}
```

**Response 400 (Error de validación):**

```json
{
  "error": "Email is required"
}
```

**Comportamiento:**

- El endpoint siempre devuelve el mismo mensaje exitoso, incluso si el email no existe (por seguridad)
- El usuario recibirá un email con un código OTP de 6 dígitos
- El código expira en 10 minutos
- Hay un cooldown de 60 segundos entre solicitudes

---

### 2. Restablecer Contraseña con OTP

**POST** `/api/auth/reset-password-otp`

Verifica el código OTP y restablece la contraseña del usuario.

**Headers:**

```
x-api-key: tu-public-api-key
Content-Type: application/json
```

**Request:**

```json
{
  "email": "usuario@example.com",
  "otpCode": "123456",
  "newPassword": "nuevaContraseña123"
}
```

**Validaciones:**

- `email`: Debe ser un email válido
- `otpCode`: Debe ser exactamente 6 dígitos numéricos
- `newPassword`: Mínimo 6 caracteres, máximo 25 caracteres

**Response 200 (Contraseña restablecida exitosamente):**

```json
{
  "user": {
    "id": 1,
    "email": "usuario@example.com",
    "name": "Juan",
    "lastname": "Pérez"
    // ... otros campos del usuario
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response 400 (Código OTP inválido):**

```json
{
  "error": "Código incorrecto. Te quedan 4 intento(s)."
}
```

**Response 400 (Código OTP expirado):**

```json
{
  "error": "El código de restablecimiento ha expirado. Por favor solicita uno nuevo."
}
```

**Response 400 (Código OTP ya utilizado):**

```json
{
  "error": "Este código de restablecimiento ya ha sido utilizado."
}
```

**Response 400 (Máximo de intentos excedido):**

```json
{
  "error": "Se excedió el número máximo de intentos (5). Por favor solicita un nuevo código."
}
```

**Response 400 (Validación de contraseña):**

```json
{
  "error": "New password must be at least 6 characters"
}
```

**Comportamiento:**

- Si el código OTP es válido, la contraseña se restablece
- El código OTP se invalida después de usarlo (no se puede reutilizar)
- El usuario recibe un token JWT y un refresh token para iniciar sesión automáticamente
- Máximo 5 intentos por código OTP

---

## 📊 Flujo Completo de Password Reset

### Paso 1: Usuario solicita restablecer contraseña

1. Usuario ingresa su email en la pantalla "Olvidé mi contraseña"
2. Frontend llama a `POST /api/auth/forgot-password-otp`
3. Usuario recibe email con código OTP de 6 dígitos
4. Frontend muestra pantalla para ingresar el código OTP

### Paso 2: Usuario ingresa código OTP y nueva contraseña

1. Usuario ingresa el código OTP recibido por email
2. Usuario ingresa su nueva contraseña (mínimo 6 caracteres, máximo 25)
3. Usuario confirma la nueva contraseña (validación en frontend)
4. Frontend llama a `POST /api/auth/reset-password-otp`
5. Si el código es válido:
   - La contraseña se actualiza
   - El usuario recibe tokens JWT (access token y refresh token)
   - Frontend guarda los tokens y redirige al usuario a la pantalla principal

### Paso 3: Usuario inicia sesión automáticamente

- El usuario está autenticado (tiene los tokens JWT)
- Puede usar la aplicación normalmente
- No necesita iniciar sesión nuevamente

---

## ⏱️ Manejo de Tiempos

### Expiración del OTP

- **Duración:** 10 minutos (600 segundos)
- **Campo:** `expiresInSeconds` - segundos restantes hasta expiración
- **Uso:** Mostrar countdown al usuario
- **Cuando expira:** El usuario debe solicitar un nuevo código

### Cooldown entre Solicitudes

- **Duración:** 60 segundos
- **Campo:** `cooldownSeconds` - segundos restantes de cooldown
- **Campo:** `canResendAt` - fecha/hora cuando puede solicitar otro OTP
- **Uso:** Deshabilitar botón de "Reenviar código" hasta que pase el cooldown

### Intentos Máximos

- **Máximo:** 5 intentos por código OTP
- **Cuando se excede:** El código OTP se invalida y el usuario debe solicitar uno nuevo

---

## 🎨 Ejemplo de Implementación Frontend

### React/TypeScript Example

```typescript
// Configuración
const API_BASE_URL = 'http://localhost:3000/api/auth';
const API_KEY = 'tu-public-api-key';

// Tipos
interface ForgotPasswordOtpResponse {
  message: string;
  expiresAt: string;
  expiresInSeconds: number;
  cooldownSeconds: number;
  canResendAt: string;
}

interface ResetPasswordOtpResponse {
  user: {
    id: number;
    email: string;
    name: string | null;
    lastname: string | null;
    // ... otros campos
  };
  token: string; // JWT access token
  refreshToken: string; // JWT refresh token
}

// Función para solicitar password reset OTP
async function forgotPasswordOtp(email: string): Promise<ForgotPasswordOtpResponse> {
  const response = await fetch(`${API_BASE_URL}/forgot-password-otp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY,
    },
    body: JSON.stringify({ email }),
  });

  if (response.status === 429) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Cooldown activo. Por favor espera antes de solicitar otro código.');
  }

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Error al solicitar código de restablecimiento');
  }

  return response.json();
}

// Función para restablecer contraseña con OTP
async function resetPasswordOtp(
  email: string,
  otpCode: string,
  newPassword: string
): Promise<ResetPasswordOtpResponse> {
  const response = await fetch(`${API_BASE_URL}/reset-password-otp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY,
    },
    body: JSON.stringify({
      email,
      otpCode,
      newPassword,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Error al restablecer contraseña');
  }

  return response.json();
}

// Hook de React para password reset
import { useState } from 'react';

interface UsePasswordResetResult {
  sendOtp: (email: string) => Promise<void>;
  resetPassword: (email: string, otpCode: string, newPassword: string) => Promise<void>;
  loading: boolean;
  error: string | null;
  otpData: ForgotPasswordOtpResponse | null;
  tokens: ResetPasswordOtpResponse | null;
}

const usePasswordReset = (): UsePasswordResetResult => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [otpData, setOtpData] = useState<ForgotPasswordOtpResponse | null>(null);
  const [tokens, setTokens] = useState<ResetPasswordOtpResponse | null>(null);

  const sendOtp = async (email: string) => {
    setLoading(true);
    setError(null);

    try {
      const data = await forgotPasswordOtp(email);
      setOtpData(data);
    } catch (err: any) {
      setError(err.message || 'Error al enviar código de restablecimiento');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (email: string, otpCode: string, newPassword: string) => {
    setLoading(true);
    setError(null);

    try {
      const data = await resetPasswordOtp(email, otpCode, newPassword);
      setTokens(data);
      // Guardar tokens en almacenamiento local o contexto
      localStorage.setItem('token', data.token);
      localStorage.setItem('refreshToken', data.refreshToken);
    } catch (err: any) {
      setError(err.message || 'Error al restablecer contraseña');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    sendOtp,
    resetPassword,
    loading,
    error,
    otpData,
    tokens,
  };
};

// Ejemplo de uso en componente
function PasswordResetScreen() {
  const { sendOtp, resetPassword, loading, error, otpData } = usePasswordReset();
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [countdown, setCountdown] = useState(0);

  // Countdown timer
  useEffect(() => {
    if (otpData?.expiresInSeconds) {
      setCountdown(otpData.expiresInSeconds);
      const interval = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [otpData]);

  const handleSendOtp = async () => {
    try {
      await sendOtp(email);
      setStep('otp');
    } catch (err) {
      // Error ya está en el estado
    }
  };

  const handleResetPassword = async () => {
    if (newPassword !== confirmPassword) {
      alert('Las contraseñas no coinciden');
      return;
    }

    if (newPassword.length < 6) {
      alert('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    if (newPassword.length > 25) {
      alert('La contraseña debe tener máximo 25 caracteres');
      return;
    }

    try {
      await resetPassword(email, otpCode, newPassword);
      // Redirigir a la pantalla principal o mostrar mensaje de éxito
      alert('Contraseña restablecida exitosamente');
    } catch (err) {
      // Error ya está en el estado
    }
  };

  if (step === 'email') {
    return (
      <div>
        <h1>Olvidé mi contraseña</h1>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Ingresa tu email"
        />
        {error && <p style={{ color: 'red' }}>{error}</p>}
        <button onClick={handleSendOtp} disabled={loading || !email}>
          {loading ? 'Enviando...' : 'Enviar código'}
        </button>
      </div>
    );
  }

  return (
    <div>
      <h1>Restablecer contraseña</h1>
      <p>Ingresa el código que recibiste por email</p>
      {countdown > 0 && (
        <p>El código expira en {Math.floor(countdown / 60)}:{(countdown % 60).toString().padStart(2, '0')}</p>
      )}
      <input
        type="text"
        value={otpCode}
        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
        placeholder="Código OTP (6 dígitos)"
        maxLength={6}
      />
      <input
        type="password"
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
        placeholder="Nueva contraseña"
      />
      <input
        type="password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        placeholder="Confirmar contraseña"
      />
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <button onClick={handleResetPassword} disabled={loading || !otpCode || !newPassword}>
        {loading ? 'Restableciendo...' : 'Restablecer contraseña'}
      </button>
      <button onClick={() => setStep('email')}>Volver</button>
    </div>
  );
}
```

---

## 🔒 Diferencias con OTP Normal

| Característica                   | OTP Normal (`/api/otp/*`)                  | Password Reset OTP (`/api/auth/*`) |
| -------------------------------- | ------------------------------------------ | ---------------------------------- |
| **Propósito**                    | Verificación de email/registro             | Restablecer contraseña             |
| **Requiere usuario existente**   | No (funciona para usuarios no registrados) | Sí (solo usuarios registrados)     |
| **Retorna token JWT**            | Sí (en `/verify`)                          | Sí (en `/reset-password-otp`)      |
| **Email siempre responde éxito** | Sí (por seguridad)                         | Sí (por seguridad)                 |
| **Expiración**                   | 10 minutos                                 | 10 minutos                         |
| **Cooldown**                     | 60 segundos                                | 60 segundos                        |
| **Intentos máximos**             | 5 intentos                                 | 5 intentos                         |

---

## ⚠️ Consideraciones Importantes

### Seguridad

- El endpoint siempre devuelve el mismo mensaje exitoso, incluso si el email no existe (para evitar enumeración de usuarios)
- El código OTP solo es válido por 10 minutos
- Solo se permiten 5 intentos por código OTP
- El código OTP se invalida después de usarlo exitosamente
- Hay un cooldown de 60 segundos entre solicitudes de nuevos códigos

### Validaciones Frontend

- Validar que el email tenga formato válido antes de enviar
- Validar que el código OTP tenga exactamente 6 dígitos numéricos
- Validar que la contraseña tenga entre 6 y 25 caracteres
- Validar que las contraseñas coincidan antes de enviar
- Mostrar countdown del tiempo de expiración
- Deshabilitar botón de reenvío durante el cooldown

### Manejo de Errores

- **429 (Cooldown)**: Mostrar mensaje y deshabilitar botón de reenvío
- **400 (OTP inválido)**: Mostrar intentos restantes
- **400 (OTP expirado)**: Permitir solicitar nuevo código
- **400 (Máximo intentos)**: Requerir solicitar nuevo código
- **400 (Validación)**: Mostrar mensaje específico del error

### Tokens JWT

- Después de restablecer la contraseña exitosamente, el usuario recibe tokens JWT
- Guardar los tokens en almacenamiento seguro (localStorage, AsyncStorage, SecureStore)
- Usar el token en todas las requests autenticadas: `Authorization: Bearer <token>`
- El token expira en 24 horas
- El refresh token expira en 30 días

---

## 📝 Checklist de Implementación

- [ ] Implementar pantalla "Olvidé mi contraseña"
- [ ] Implementar pantalla de ingreso de código OTP y nueva contraseña
- [ ] Integrar endpoint `POST /api/auth/forgot-password-otp`
- [ ] Integrar endpoint `POST /api/auth/reset-password-otp`
- [ ] Implementar validaciones de email, OTP y contraseña
- [ ] Implementar countdown de expiración del OTP
- [ ] Implementar cooldown entre solicitudes
- [ ] Manejar errores (429, 400, etc.)
- [ ] Guardar tokens JWT después de restablecer contraseña
- [ ] Redirigir al usuario después de restablecer contraseña exitosamente
- [ ] Mostrar mensajes de error amigables al usuario

---

## 🆘 Soporte

Si tienes dudas o problemas con la integración, consulta la documentación de la API o contacta al equipo de backend.
