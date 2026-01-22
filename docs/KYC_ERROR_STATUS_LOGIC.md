# Lógica de Validación para Mostrar Error en KYC

## Objetivo
Mostrar un estado de error en el frontend **solo cuando**:
1. El KYC **ya fue enviado a Didit** (verificación completada)
2. La verificación **realmente falló** (fue rechazada/declinada)

## Campos a Validar

### Campos Principales (de ambos endpoints)

```typescript
interface KycStatusResponse {
  isVerified: boolean;                    // false = no verificado
  verificationStatus: string | null;      // "APPROVED" | "DECLINED" | "PENDING" | null
  verificationResults: {
    hasBeenSentToDidit: boolean;          // true = ya fue enviado a Didit
    idVerification: {
      requestId: string | null;
      status: string | null;              // "Approved" | "Declined" | "Pending" | null
      completed: boolean;                  // true = verificación completada
      result?: {
        status: string;
      };
    } | null;
    faceMatch: {
      requestId: string | null;
      status: string | null;              // "Approved" | "Declined" | "Pending" | null
      score: number | null;               // 0-100
      completed: boolean;                  // true = verificación completada
      result?: {
        status: string;
        score: number;
        meetsThreshold: boolean | null;
      };
    } | null;
  };
}
```

## Lógica de Validación para Mostrar Error

### ✅ Mostrar Error (KYC Falló)

Mostrar error cuando **TODAS** estas condiciones se cumplen:

```typescript
function shouldShowError(kycStatus: KycStatusResponse): boolean {
  // 1. Debe haber sido enviado a Didit
  if (!kycStatus.verificationResults?.hasBeenSentToDidit) {
    return false; // No mostrar error si aún no fue enviado
  }

  // 2. No debe estar verificado
  if (kycStatus.isVerified === true) {
    return false; // No mostrar error si está verificado
  }

  // 3. Verificar que realmente falló (no está pendiente)
  const verificationStatus = kycStatus.verificationStatus?.toUpperCase();
  const isDeclined = verificationStatus === "DECLINED" || 
                     verificationStatus === "REJECTED" ||
                     verificationStatus === "FAILED";

  // 4. Verificar resultados específicos de Didit
  const idVerification = kycStatus.verificationResults?.idVerification;
  const faceMatch = kycStatus.verificationResults?.faceMatch;

  // Si tiene resultados completos de Didit, verificar esos
  if (idVerification?.completed || faceMatch?.completed) {
    const idStatus = idVerification?.status?.toUpperCase();
    const faceStatus = faceMatch?.status?.toUpperCase();
    
    // Error si ID verification falló
    const idFailed = idVerification?.completed && 
                     idStatus === "DECLINED";
    
    // Error si Face Match falló (declined o score bajo)
    const faceFailed = faceMatch?.completed && 
                       (faceStatus === "DECLINED" || 
                        (faceMatch.score !== null && faceMatch.score < 70));
    
    // Mostrar error si alguna verificación falló
    if (idFailed || faceFailed) {
      return true;
    }
  }

  // Si no hay resultados detallados pero el status general es DECLINED
  if (isDeclined) {
    return true;
  }

  return false;
}
```

### ❌ NO Mostrar Error (Casos que NO son error)

**NO mostrar error cuando:**

1. **Aún no fue enviado a Didit:**
   ```typescript
   verificationResults.hasBeenSentToDidit === false
   ```

2. **Está verificado:**
   ```typescript
   isVerified === true
   ```

3. **Está pendiente o en proceso:**
   ```typescript
   verificationStatus === "PENDING" || 
   verificationStatus === "IN_REVIEW" ||
   verificationStatus === null
   ```

4. **Las verificaciones aún están procesando:**
   ```typescript
   idVerification.status === "Pending" || 
   idVerification.status === null ||
   faceMatch.status === "Pending" || 
   faceMatch.status === null
   ```

5. **Las verificaciones no están completadas:**
   ```typescript
   idVerification.completed === false ||
   faceMatch.completed === false
   ```

## Ejemplo de Implementación en React/TypeScript

```typescript
interface KycStatus {
  isVerified: boolean;
  verificationStatus: string | null;
  verificationResults?: {
    hasBeenSentToDidit: boolean;
    idVerification?: {
      status: string | null;
      completed: boolean;
    } | null;
    faceMatch?: {
      status: string | null;
      score: number | null;
      completed: boolean;
    } | null;
  };
}

function getKycErrorStatus(kycStatus: KycStatus): {
  hasError: boolean;
  errorMessage?: string;
  errorDetails?: {
    idVerificationFailed?: boolean;
    faceMatchFailed?: boolean;
    reason?: string;
  };
} {
  // No error si no fue enviado a Didit
  if (!kycStatus.verificationResults?.hasBeenSentToDidit) {
    return { hasError: false };
  }

  // No error si está verificado
  if (kycStatus.isVerified) {
    return { hasError: false };
  }

  const verificationStatus = kycStatus.verificationStatus?.toUpperCase();
  const idVerification = kycStatus.verificationResults?.idVerification;
  const faceMatch = kycStatus.verificationResults?.faceMatch;

  // Verificar si está pendiente (no es error)
  if (verificationStatus === "PENDING" || 
      verificationStatus === "IN_REVIEW" ||
      verificationStatus === null) {
    return { hasError: false };
  }

  // Verificar resultados específicos
  const idStatus = idVerification?.status?.toUpperCase();
  const faceStatus = faceMatch?.status?.toUpperCase();
  
  const idFailed = idVerification?.completed && 
                   idStatus === "DECLINED";
  
  const faceFailed = faceMatch?.completed && 
                     (faceStatus === "DECLINED" || 
                      (faceMatch.score !== null && faceMatch.score < 70));

  // Si el status general es DECLINED o alguna verificación falló
  const isDeclined = verificationStatus === "DECLINED" || 
                     verificationStatus === "REJECTED" ||
                     verificationStatus === "FAILED";

  if (isDeclined || idFailed || faceFailed) {
    let errorMessage = "La verificación KYC fue rechazada.";
    const errorDetails: any = {};

    if (idFailed) {
      errorDetails.idVerificationFailed = true;
      errorMessage += " El documento no fue aprobado.";
    }

    if (faceFailed) {
      errorDetails.faceMatchFailed = true;
      if (faceMatch?.score !== null && faceMatch.score < 70) {
        errorDetails.reason = `El match facial no alcanzó el umbral requerido (score: ${faceMatch.score}/100).`;
      } else {
        errorDetails.reason = "El match facial fue rechazado.";
      }
    }

    return {
      hasError: true,
      errorMessage,
      errorDetails,
    };
  }

  return { hasError: false };
}

// Uso en componente
function KycStatusComponent() {
  const { data: kycStatus } = useKycStatus();
  const errorStatus = getKycErrorStatus(kycStatus);

  if (errorStatus.hasError) {
    return (
      <ErrorBanner>
        <h3>Verificación Rechazada</h3>
        <p>{errorStatus.errorMessage}</p>
        {errorStatus.errorDetails?.reason && (
          <p>{errorStatus.errorDetails.reason}</p>
        )}
        <Button onClick={handleRetry}>Reintentar Verificación</Button>
      </ErrorBanner>
    );
  }

  // ... resto del componente
}
```

## Resumen de Validación

### ✅ Mostrar Error cuando:
- `hasBeenSentToDidit === true` **Y**
- `isVerified === false` **Y**
- (`verificationStatus === "DECLINED"` **O**
- `idVerification.status === "Declined"` con `completed === true` **O**
- `faceMatch.status === "Declined"` con `completed === true` **O**
- `faceMatch.score < 70` con `completed === true`)

### ❌ NO Mostrar Error cuando:
- `hasBeenSentToDidit === false` (aún no enviado)
- `isVerified === true` (ya está verificado)
- `verificationStatus === "PENDING"` o `null` (en proceso)
- `idVerification.status === "Pending"` o `null` (procesando)
- `faceMatch.status === "Pending"` o `null` (procesando)
- `completed === false` (aún no completado)

## Estados Visuales Recomendados

1. **Sin enviar a Didit** (`hasBeenSentToDidit === false`):
   - Estado: "Pendiente de verificación"
   - Color: Azul/Gris
   - Acción: "Verificar documentos"

2. **Enviado pero pendiente** (`hasBeenSentToDidit === true` + status "PENDING"):
   - Estado: "Verificación en proceso"
   - Color: Amarillo/Naranja
   - Acción: "Esperando resultado"

3. **Verificación exitosa** (`isVerified === true`):
   - Estado: "Verificado"
   - Color: Verde
   - Acción: Ninguna

4. **Verificación fallida** (según lógica de error):
   - Estado: "Verificación rechazada"
   - Color: Rojo
   - Acción: "Reintentar verificación"

