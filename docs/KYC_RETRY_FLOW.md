# KYC Retry Flow - Frontend Integration Guide

## Overview
Este documento describe cómo implementar el flujo de reintento de verificación KYC en el frontend. Permite a los usuarios reiniciar su proceso de verificación cuando:
- La verificación fue rechazada (DECLINED)
- El usuario quiere intentar con nuevos documentos
- El usuario cometió errores al subir documentos

---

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

## Endpoint de Reset

### POST `/api/kyc/reset`

Resetea el proceso de verificación KYC del usuario autenticado, permitiendo que suba nuevos documentos y vuelva a intentar.

**Request:**
```typescript
POST /api/kyc/reset
Headers: {
  'Authorization': `Bearer ${token}`,
  'Content-Type': 'application/json'
}
Body: {
  deleteS3Files?: boolean  // Opcional, default: false
}
```

**Response - Éxito (200):**
```json
{
  "message": "KYC verification reset successfully. You can now upload new documents and try again."
}
```

**Response - Error - Ya Verificado (400):**
```json
{
  "message": "Cannot reset a verified KYC. Please contact support if you need to update your verification."
}
```

**Response - Error - No Encontrado (400):**
```json
{
  "message": "No KYC verification found for this user"
}
```

**Response - Error - No Autenticado (401):**
```json
{
  "message": "User not authenticated"
}
```

---

## Flujo Completo de Reintento

### 1. Verificar Estado Actual

Primero, verifica el estado actual del KYC del usuario:

```typescript
// GET /api/kyc/upload-status
const checkKycStatus = async () => {
  const response = await fetch(`${API_BASE_URL}/upload-status`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });
  
  const data = await response.json();
  
  // Estados posibles:
  // - currentStep: "document-front" | "document-back" | "selfie" | "complete"
  // - uploadStatus: "pending" | "partial" | "complete"
  // - isVerified: boolean
  // - verificationStatus: "APPROVED" | "DECLINED" | "PENDING" | null
  
  return data;
};
```

### 2. Determinar si se Puede Resetear

```typescript
const canResetKyc = (kycStatus: any): boolean => {
  // No se puede resetear si:
  // 1. Ya está verificado (isVerified: true)
  // 2. No existe registro KYC
  
  if (kycStatus.isVerified) {
    return false; // Ya verificado, no se puede resetear
  }
  
  // Se puede resetear si:
  // - Estado es "DECLINED" o "REJECTED"
  // - Hay documentos subidos pero la verificación falló
  // - El usuario quiere reiniciar el proceso
  
  const status = kycStatus.verificationStatus?.toUpperCase();
  const canReset = 
    status === "DECLINED" || 
    status === "REJECTED" ||
    (kycStatus.uploadStatus === "complete" && !kycStatus.isVerified);
  
  return canReset;
};
```

### 3. Resetear KYC

```typescript
const resetKyc = async (deleteS3Files: boolean = false): Promise<boolean> => {
  try {
    const response = await fetch(`${API_BASE_URL}/reset`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        deleteS3Files, // true para eliminar archivos, false para mantenerlos
      }),
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to reset KYC');
    }
    
    const data = await response.json();
    console.log('KYC reset successfully:', data.message);
    return true;
  } catch (error) {
    console.error('Error resetting KYC:', error);
    throw error;
  }
};
```

### 4. Reiniciar el Flujo de Subida

Después del reset, el usuario puede volver a subir documentos:

```typescript
// El flujo es el mismo que el inicial:
// 1. Subir documento frontal
// 2. Subir reverso del documento
// 3. Subir selfie
// 4. Verificar

// Ver KYC_RN_INTEGRATION.md para los detalles de subida
```

---

## Ejemplo Completo - React Native

```typescript
import React, { useState, useEffect } from 'react';
import { View, Text, Button, Alert } from 'react-native';

const KycRetryScreen = () => {
  const [kycStatus, setKycStatus] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [canReset, setCanReset] = useState(false);

  const API_BASE_URL = 'https://your-api-domain.com/api/kyc';
  const token = 'your-jwt-token'; // Obtener del storage

  // Verificar estado al cargar
  useEffect(() => {
    checkStatus();
  }, []);

  const checkStatus = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/upload-status`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      const data = await response.json();
      setKycStatus(data);
      
      // Determinar si se puede resetear
      const canResetValue = 
        !data.isVerified && 
        (data.verificationStatus === 'DECLINED' || 
         data.verificationStatus === 'REJECTED' ||
         (data.uploadStatus === 'complete' && !data.isVerified));
      
      setCanReset(canResetValue);
    } catch (error) {
      console.error('Error checking status:', error);
      Alert.alert('Error', 'No se pudo verificar el estado del KYC');
    }
  };

  const handleReset = async () => {
    Alert.alert(
      'Reiniciar Verificación',
      '¿Estás seguro de que quieres reiniciar tu verificación KYC? Deberás volver a subir todos los documentos.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Reiniciar',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              const response = await fetch(`${API_BASE_URL}/reset`, {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  deleteS3Files: false, // Mantener archivos para auditoría
                }),
              });
              
              if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message);
              }
              
              const data = await response.json();
              Alert.alert('Éxito', data.message);
              
              // Recargar estado
              await checkStatus();
              
              // Navegar a pantalla de subida de documentos
              // navigation.navigate('KycUpload');
            } catch (error: any) {
              Alert.alert('Error', error.message || 'No se pudo reiniciar el KYC');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  if (!kycStatus) {
    return <Text>Cargando...</Text>;
  }

  return (
    <View style={{ padding: 20 }}>
      <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 20 }}>
        Estado de Verificación KYC
      </Text>
      
      <View style={{ marginBottom: 10 }}>
        <Text>Estado: {kycStatus.verificationStatus || 'Pendiente'}</Text>
        <Text>Verificado: {kycStatus.isVerified ? 'Sí' : 'No'}</Text>
        <Text>Subida: {kycStatus.uploadStatus}</Text>
        <Text>Paso actual: {kycStatus.currentStep}</Text>
      </View>

      {kycStatus.isVerified ? (
        <View>
          <Text style={{ color: 'green', marginBottom: 10 }}>
            ✅ Tu verificación KYC está aprobada
          </Text>
          <Text style={{ color: 'gray', fontSize: 12 }}>
            No puedes reiniciar una verificación aprobada. 
            Contacta a soporte si necesitas actualizar tu información.
          </Text>
        </View>
      ) : canReset ? (
        <View>
          <Text style={{ color: 'orange', marginBottom: 10 }}>
            ⚠️ Tu verificación fue rechazada o no completada
          </Text>
          <Button
            title={loading ? 'Reiniciando...' : 'Reiniciar Verificación'}
            onPress={handleReset}
            disabled={loading}
          />
          <Text style={{ color: 'gray', fontSize: 12, marginTop: 10 }}>
            Al reiniciar, deberás volver a subir todos los documentos.
          </Text>
        </View>
      ) : (
        <View>
          <Text style={{ color: 'blue', marginBottom: 10 }}>
            📋 Continúa con tu verificación
          </Text>
          <Text>
            Paso actual: {kycStatus.currentStep}
          </Text>
          {/* Botón para continuar con la subida */}
        </View>
      )}
    </View>
  );
};

export default KycRetryScreen;
```

---

## Estados y UI Recomendados

### Estado: Verificado (isVerified: true)
- **UI**: Mostrar badge verde "Verificado"
- **Acción**: No mostrar botón de reset
- **Mensaje**: "Tu verificación KYC está aprobada"

### Estado: Rechazado (verificationStatus: "DECLINED")
- **UI**: Mostrar badge rojo "Rechazado"
- **Acción**: Mostrar botón "Reintentar Verificación"
- **Mensaje**: "Tu verificación fue rechazada. Puedes reiniciar y subir nuevos documentos."

### Estado: En Progreso (uploadStatus: "partial")
- **UI**: Mostrar progreso de subida
- **Acción**: Permitir continuar subiendo o resetear
- **Mensaje**: "Continúa subiendo tus documentos"

### Estado: Pendiente (uploadStatus: "pending")
- **UI**: Mostrar instrucciones iniciales
- **Acción**: Comenzar subida de documentos
- **Mensaje**: "Comienza tu verificación KYC"

---

## Manejo de Errores

```typescript
const handleResetError = (error: any) => {
  if (error.message.includes('already verified')) {
    Alert.alert(
      'No se puede reiniciar',
      'Tu verificación KYC ya está aprobada. Contacta a soporte si necesitas actualizar tu información.',
      [{ text: 'OK' }]
    );
  } else if (error.message.includes('not found')) {
    Alert.alert(
      'No encontrado',
      'No se encontró un proceso de verificación KYC. Puedes comenzar uno nuevo.',
      [{ text: 'OK' }]
    );
  } else {
    Alert.alert(
      'Error',
      error.message || 'No se pudo reiniciar la verificación. Intenta nuevamente.',
      [{ text: 'OK' }]
    );
  }
};
```

---

## Flujo Recomendado en la UI

### Pantalla de Estado KYC

```
┌─────────────────────────────────┐
│  Estado de Verificación KYC     │
├─────────────────────────────────┤
│                                 │
│  [Badge: Verificado/Rechazado]  │
│                                 │
│  Estado: DECLINED               │
│  Última verificación: [fecha]   │
│                                 │
│  [Botón: Reintentar]            │
│                                 │
│  ℹ️ Al reiniciar, deberás       │
│     volver a subir todos los    │
│     documentos.                 │
│                                 │
└─────────────────────────────────┘
```

### Diálogo de Confirmación

```
┌─────────────────────────────────┐
│  ¿Reiniciar Verificación?       │
├─────────────────────────────────┤
│                                 │
│  ¿Estás seguro de que quieres   │
│  reiniciar tu verificación KYC? │
│                                 │
│  Deberás volver a subir todos   │
│  los documentos.                │
│                                 │
│  [Cancelar]  [Reiniciar]        │
│                                 │
└─────────────────────────────────┘
```

---

## Consideraciones Importantes

### 1. **deleteS3Files**
- **false (default)**: Mantiene archivos en S3 para auditoría
- **true**: Elimina archivos físicamente de S3
- **Recomendación**: Usar `false` por defecto para mantener historial

### 2. **Límites de Reintentos**
- Actualmente no hay límite de reintentos
- Considera implementar un límite en el frontend si es necesario
- Puedes trackear intentos usando `createdAt` y `updatedAt` del registro KYC

### 3. **Feedback al Usuario**
- Siempre muestra un mensaje claro después del reset
- Indica que debe volver a subir todos los documentos
- Proporciona feedback sobre por qué fue rechazado (si está disponible)

### 4. **Navegación**
- Después del reset exitoso, redirige al usuario a la pantalla de subida de documentos
- O actualiza el estado y muestra el primer paso de subida

---

## Ejemplo de Integración con el Flujo Principal

```typescript
// En tu componente principal de KYC
const KycFlow = () => {
  const [step, setStep] = useState<'status' | 'upload' | 'verify'>('status');
  const [kycStatus, setKycStatus] = useState<any>(null);

  useEffect(() => {
    loadKycStatus();
  }, []);

  const loadKycStatus = async () => {
    const status = await checkKycStatus();
    setKycStatus(status);
    
    // Determinar paso inicial
    if (status.isVerified) {
      setStep('status'); // Mostrar estado verificado
    } else if (status.canVerify) {
      setStep('verify'); // Listo para verificar
    } else {
      setStep('upload'); // Necesita subir documentos
    }
  };

  const handleReset = async () => {
    await resetKyc();
    await loadKycStatus(); // Recargar estado
    setStep('upload'); // Ir a subida de documentos
  };

  return (
    <>
      {step === 'status' && (
        <KycStatusScreen 
          status={kycStatus} 
          onReset={handleReset}
        />
      )}
      {step === 'upload' && (
        <KycUploadScreen 
          onComplete={() => setStep('verify')}
        />
      )}
      {step === 'verify' && (
        <KycVerifyScreen 
          onComplete={loadKycStatus}
        />
      )}
    </>
  );
};
```

---

## Resumen de Endpoints

| Endpoint | Método | Descripción |
|----------|--------|-------------|
| `/upload-status` | GET | Obtener estado actual del KYC |
| `/reset` | POST | Reiniciar proceso de verificación |
| `/upload-document-front` | POST | Subir documento frontal |
| `/upload-document-back` | POST | Subir reverso del documento |
| `/upload-selfie` | POST | Subir selfie |
| `/verify` | POST | Verificar documentos con Didit |

---

## Checklist de Implementación

- [ ] Implementar función `checkKycStatus()`
- [ ] Implementar función `resetKyc()`
- [ ] Agregar lógica para determinar si se puede resetear
- [ ] Crear UI para mostrar estado de verificación
- [ ] Agregar botón de "Reintentar" cuando corresponda
- [ ] Implementar diálogo de confirmación
- [ ] Manejar errores apropiadamente
- [ ] Navegar a pantalla de subida después del reset
- [ ] Mostrar feedback claro al usuario
- [ ] Probar flujo completo de reintento

---

## Soporte

Si tienes preguntas o problemas con la implementación, consulta:
- `KYC_RN_INTEGRATION.md` - Guía completa de integración KYC
- `KYC_ENV_VARIABLES.md` - Variables de entorno necesarias

