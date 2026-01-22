# KYC Integration Guide - React Native

## Overview
Este documento describe cómo integrar el flujo de verificación KYC (Know Your Customer) en la aplicación React Native. El flujo consiste en subir 3 imágenes (documento frontal, reverso y selfie) y luego verificar con Didit.

## Base URL
```
https://your-api-domain.com/api/kyc
```

## Authentication
Todos los endpoints requieren autenticación JWT. Incluir el token en el header:
```
Authorization: Bearer {token}
```

---

## ⚠️ IMPORTANTE: Cómo Obtener el KYC ID

**NO uses `GET /api/kyc/:id`** - ese endpoint es solo para administradores y requiere el ID de la verificación KYC.

**Para obtener el estado y el KYC ID de tu usuario:**
1. Usa `GET /api/kyc/upload-status` (no requiere ningún ID)
2. El `kycId` viene en la respuesta: `{ "kycId": 123, ... }`
3. Guarda ese `kycId` si necesitas referenciarlo más adelante

**Ejemplo:**
```typescript
// ✅ CORRECTO - Obtener estado y kycId
const response = await fetch(`${API_BASE_URL}/upload-status`, {
  headers: { 'Authorization': `Bearer ${token}` }
});
const data = await response.json();
const kycId = data.kycId; // Este es el ID que necesitas

// ❌ INCORRECTO - No uses este endpoint desde el frontend
// GET /api/kyc/:id (solo para admins)
```

---

## Flujo Completo

### 1. Obtener Estado Actual
**GET** `/api/kyc/upload-status`

Obtiene el estado actual de las subidas y el siguiente paso a completar.

**Response:**
```json
{
  "currentStep": "document-front", // "document-front" | "document-back" | "selfie" | "complete"
  "uploadStatus": "pending", // "pending" | "partial" | "complete"
  "steps": {
    "document-front": {
      "completed": false,
      "uploadedAt": null
    },
    "document-back": {
      "completed": false,
      "uploadedAt": null
    },
    "selfie": {
      "completed": false,
      "uploadedAt": null
    }
  },
  "canVerify": false, // true cuando las 3 imágenes están subidas
  "isVerified": false,
  "verificationStatus": null,
  "kycId": 123 // ⚠️ IMPORTANTE: Este es el ID de la verificación KYC. Guárdalo si necesitas referenciarlo.
}
```

**⚠️ IMPORTANTE:**
- Este endpoint NO requiere ningún ID en la URL
- El `kycId` viene en la respuesta
- NO uses `GET /api/kyc/:id` - ese endpoint es solo para admins
- Si necesitas el `kycId`, guárdalo de esta respuesta

**Uso:**
- Llamar al cargar la pantalla de KYC
- Después de cada subida exitosa
- Para determinar qué paso mostrar al usuario

---

### 2. Subir Documento Frontal
**POST** `/api/kyc/upload-document-front`

**Content-Type:** `multipart/form-data`

**Body:**
- `file`: Archivo de imagen (JPG, PNG, max 10MB)

**Response:**
```json
{
  "message": "Document front uploaded successfully",
  "url": "https://s3.../kyc/123/document-front.jpg",
  "s3Key": "kyc/123/document-front.jpg"
}
```

**Errores:**
- `400`: No se envió archivo o archivo inválido
- `401`: No autenticado
- `500`: Error al subir

---

### 3. Subir Reverso del Documento
**POST** `/api/kyc/upload-document-back`

**Content-Type:** `multipart/form-data`

**Body:**
- `file`: Archivo de imagen (JPG, PNG, max 10MB)

**Response:**
```json
{
  "message": "Document back uploaded successfully",
  "url": "https://s3.../kyc/123/document-back.jpg",
  "s3Key": "kyc/123/document-back.jpg"
}
```

---

### 4. Subir Selfie
**POST** `/api/kyc/upload-selfie`

**Content-Type:** `multipart/form-data`

**Body:**
- `file`: Archivo de imagen (JPG, PNG, max 10MB)

**Response:**
```json
{
  "message": "Selfie uploaded successfully",
  "url": "https://s3.../kyc/123/selfie.jpg",
  "s3Key": "kyc/123/selfie.jpg"
}
```

---

### 5. Verificar Documentos (Síncrono)
**POST** `/api/kyc/verify`

Procesa las 3 imágenes con Didit. **Este proceso puede tardar 30-60 segundos**.

**Body:** (vacío)

**Response Exitosa:**
```json
{
  "success": true,
  "message": "KYC verification successful",
  "isVerified": true,
  "status": "APPROVED",
  "idVerificationResult": {
    "request_id": "...",
    "id_verification": {
      "status": "Approved",
      "first_name": "Elena",
      "last_name": "Martínez Sánchez",
      // ... más datos
    }
  },
  "faceMatchResult": {
    "request_id": "...",
    "face_match": {
      "status": "Approved",
      "score": 85
    }
  }
}
```

**Response Fallida:**
```json
{
  "success": false,
  "message": "Document verification failed",
  "isVerified": false,
  "status": "DECLINED",
  "idVerificationResult": { ... },
  "faceMatchResult": { ... }
}
```

**Errores:**
- `400`: Faltan documentos (no se han subido las 3 imágenes)
- `401`: No autenticado
- `500`: Error en la verificación

---

## Implementación en React Native

### Ejemplo con React Native y fetch

```typescript
const API_BASE_URL = 'https://your-api-domain.com/api/kyc';
const token = 'your-jwt-token';

// 1. Obtener estado
async function getUploadStatus() {
  const response = await fetch(`${API_BASE_URL}/upload-status`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });
  return await response.json();
}

// 2. Subir imagen
async function uploadDocument(type: 'document-front' | 'document-back' | 'selfie', imageUri: string) {
  const formData = new FormData();
  
  // En React Native, necesitas convertir la URI a un objeto de archivo
  formData.append('file', {
    uri: imageUri,
    type: 'image/jpeg', // o 'image/png'
    name: `${type}.jpg`,
  });

  const response = await fetch(`${API_BASE_URL}/upload-${type}`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'multipart/form-data',
    },
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Upload failed');
  }

  return await response.json();
}

// 3. Verificar documentos
async function verifyDocuments() {
  const response = await fetch(`${API_BASE_URL}/verify`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Verification failed');
  }

  return await response.json();
}
```

### Flujo de UI Recomendado

```typescript
// Componente de KYC
const KYCVerificationScreen = () => {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    loadStatus();
  }, []);

  const loadStatus = async () => {
    try {
      const currentStatus = await getUploadStatus();
      setStatus(currentStatus);
    } catch (error) {
      console.error('Error loading status:', error);
    }
  };

  const handleImageUpload = async (type, imageUri) => {
    setLoading(true);
    try {
      await uploadDocument(type, imageUri);
      // Recargar estado después de subir
      await loadStatus();
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    if (!status?.canVerify) {
      Alert.alert('Error', 'Por favor sube todas las imágenes primero');
      return;
    }

    setVerifying(true);
    try {
      const result = await verifyDocuments();
      if (result.isVerified) {
        Alert.alert('Éxito', 'Tu identidad ha sido verificada');
        // Navegar a siguiente pantalla
      } else {
        Alert.alert('Error', result.message || 'La verificación falló');
      }
      await loadStatus();
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setVerifying(false);
    }
  };

  if (!status) {
    return <LoadingScreen />;
  }

  return (
    <View>
      {/* Mostrar paso actual basado en status.currentStep */}
      {status.currentStep === 'document-front' && (
        <DocumentFrontStep 
          onUpload={(uri) => handleImageUpload('document-front', uri)}
          completed={status.steps['document-front'].completed}
        />
      )}
      
      {status.currentStep === 'document-back' && (
        <DocumentBackStep 
          onUpload={(uri) => handleImageUpload('document-back', uri)}
          completed={status.steps['document-back'].completed}
        />
      )}
      
      {status.currentStep === 'selfie' && (
        <SelfieStep 
          onUpload={(uri) => handleImageUpload('selfie', uri)}
          completed={status.steps['selfie'].completed}
        />
      )}

      {/* Mostrar botón de verificar cuando canVerify === true */}
      {status.canVerify && !status.isVerified && (
        <Button 
          title="Continuar" 
          onPress={handleVerify}
          loading={verifying}
        />
      )}

      {/* Mostrar estado si ya está verificado */}
      {status.isVerified && (
        <Text>Verificación completada: {status.verificationStatus}</Text>
      )}
    </View>
  );
};
```

---

## Estados y Transiciones

### Estados del Usuario:
1. **`currentStep: "document-front"`** → Mostrar cámara para documento frontal
2. **`currentStep: "document-back"`** → Mostrar cámara para reverso
3. **`currentStep: "selfie"`** → Mostrar cámara para selfie
4. **`currentStep: "complete"`** → Todas las imágenes subidas, mostrar botón "Continuar"

### Estados de Verificación:
- **`canVerify: true`** → Usuario puede proceder a verificación
- **`isVerified: true`** → KYC ya fue verificado exitosamente
- **`verificationStatus: "APPROVED"`** → Verificación exitosa
- **`verificationStatus: "DECLINED"`** → Verificación rechazada

---

## Manejo de Errores

### Errores Comunes:

1. **400 Bad Request**
   - Archivo no enviado
   - Tipo de archivo inválido (solo JPG, PNG)
   - Archivo muy grande (>10MB)

2. **401 Unauthorized**
   - Token JWT inválido o expirado
   - Usuario no autenticado

3. **500 Internal Server Error**
   - Error al subir a S3
   - Error en la verificación con Didit
   - Error en el servidor

### Validaciones en el Frontend:

```typescript
// Antes de subir
function validateImage(uri: string, maxSizeMB: number = 10): boolean {
  // Validar tamaño
  // Validar tipo (JPG, PNG)
  // Validar que sea una imagen válida
  return true;
}
```

---

## Consideraciones Importantes

1. **Timeout en Verificación**: El endpoint `/verify` puede tardar 30-60 segundos. Asegúrate de tener un timeout adecuado y mostrar un loading.

2. **Manejo de Imágenes**: En React Native, necesitas convertir la URI de la imagen a FormData correctamente.

3. **Reintentos**: Considera implementar reintentos para las subidas si fallan por problemas de red.

4. **Validación Local**: Valida el tamaño y tipo de imagen antes de subir para mejor UX.

5. **Estado Persistente**: Guarda el estado localmente para que si el usuario cierra la app, pueda continuar donde lo dejó.

---

## Ejemplo Completo de Flujo

```typescript
// 1. Usuario abre pantalla KYC
const status = await getUploadStatus();
// status.currentStep = "document-front"

// 2. Usuario toma foto del documento frontal
await uploadDocument('document-front', imageUri);
const newStatus = await getUploadStatus();
// newStatus.currentStep = "document-back"

// 3. Usuario toma foto del reverso
await uploadDocument('document-back', imageUri);
const newStatus2 = await getUploadStatus();
// newStatus2.currentStep = "selfie"

// 4. Usuario toma selfie
await uploadDocument('selfie', imageUri);
const finalStatus = await getUploadStatus();
// finalStatus.currentStep = "complete"
// finalStatus.canVerify = true

// 5. Usuario presiona "Continuar"
const verificationResult = await verifyDocuments();
// verificationResult.isVerified = true/false
```

---

## Endpoints Resumen

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/kyc/upload-status` | Obtener estado actual y siguiente paso |
| POST | `/api/kyc/upload-document-front` | Subir documento frontal |
| POST | `/api/kyc/upload-document-back` | Subir reverso del documento |
| POST | `/api/kyc/upload-selfie` | Subir selfie |
| POST | `/api/kyc/verify` | Verificar documentos con Didit (síncrono) |

---

## Notas Adicionales

- Todos los archivos se guardan en S3 con la estructura: `kyc/{userId}/document-front.jpg`
- Las imágenes se validan antes de subir (tipo y tamaño)
- La verificación es síncrona y puede tardar, mostrar loading apropiado
- El estado se actualiza automáticamente después de cada subida

