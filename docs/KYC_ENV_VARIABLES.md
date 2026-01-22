# Variables de Entorno para KYC

## Variables Requeridas para KYC

### Didit API (Requeridas)
```env
# API Key de Didit (obligatorio)
DIDIT_API_KEY=tu_api_key_de_didit_aqui

# Base URL de Didit (opcional, tiene default)
# Si no se especifica, usa: https://verification.didit.me/v2
DIDIT_BASE_URL=https://verification.didit.me/v2
```

### AWS S3 (Requeridas para almacenar imágenes)
```env
# Credenciales de AWS para S3
AWS_ACCESS_KEY_ID=tu_access_key_id
AWS_SECRET_ACCESS_KEY=tu_secret_access_key
AWS_REGION=us-east-1
AWS_S3_BUCKET=nombre-de-tu-bucket-s3
```

## Variables Opcionales

### Didit (Solo si usas webhooks o sesiones)
```env
# Webhook secret para verificar firmas (solo si usas webhooks)
DIDIT_WEBHOOK_KEY=tu_webhook_secret_key

# URL del webhook (solo si usas webhooks)
DIDIT_WEBHOOK_URL=https://tu-dominio.com/api/kyc/webhook

# Workflow ID de Didit (solo si usas sesiones)
DIDIT_WORKFLOW_ID=tu_workflow_id
```

## Ejemplo Completo de .env

```env
# ============================================
# CONFIGURACIÓN BASE
# ============================================
NODE_ENV=development
PORT=3000
DATABASE_URL=postgresql://user:password@localhost:5432/ivoo-db
JWT_SECRET=tu_jwt_secret_muy_seguro

# ============================================
# KYC - DIDIT
# ============================================
# API Key de Didit (OBLIGATORIO para KYC)
DIDIT_API_KEY=ivoo:r5\9).NYYm$8/?W#7

# Base URL de Didit (opcional, tiene default)
DIDIT_BASE_URL=https://verification.didit.me/v2

# Webhook (opcional - solo si usas webhooks, nosotros usamos verificación síncrona)
# DIDIT_WEBHOOK_KEY=tu_webhook_secret
# DIDIT_WEBHOOK_URL=https://tu-dominio.com/api/kyc/webhook
# DIDIT_WORKFLOW_ID=tu_workflow_id

# ============================================
# AWS S3 (OBLIGATORIO para almacenar imágenes KYC)
# ============================================
AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
AWS_REGION=us-east-1
AWS_S3_BUCKET=ivoo-kyc-documents

# ============================================
# OTRAS CONFIGURACIONES
# ============================================
SENTRY_DSN=https://tu-sentry-dsn@example.ingest.sentry.io/123456
```

## Variables Mínimas para KYC

Si solo quieres lo esencial para que funcione el KYC:

```env
# Didit (obligatorio)
DIDIT_API_KEY=tu_api_key_de_didit

# AWS S3 (obligatorio)
AWS_ACCESS_KEY_ID=tu_access_key
AWS_SECRET_ACCESS_KEY=tu_secret_key
AWS_REGION=us-east-1
AWS_S3_BUCKET=tu-bucket-s3
```

## Notas Importantes

1. **DIDIT_API_KEY**: Es obligatorio. Sin esto, las verificaciones fallarán.

2. **AWS S3**: Todas las variables de AWS son obligatorias para subir las imágenes de KYC a S3.

3. **DIDIT_BASE_URL**: Tiene un valor por defecto, pero puedes cambiarlo si Didit te da una URL diferente.

4. **Webhooks**: Las variables de webhook (`DIDIT_WEBHOOK_KEY`, `DIDIT_WEBHOOK_URL`) NO son necesarias porque estamos usando verificación síncrona, no webhooks.

5. **Seguridad**: 
   - Nunca commitees el archivo `.env` al repositorio
   - Usa diferentes credenciales para desarrollo, staging y producción
   - Rota las keys periódicamente

## Verificación

Para verificar que las variables están configuradas correctamente, puedes hacer una prueba:

```bash
# Verificar que las variables están cargadas
node -e "require('dotenv').config(); console.log('DIDIT_API_KEY:', process.env.DIDIT_API_KEY ? '✓ Configurado' : '✗ Faltante'); console.log('AWS_S3_BUCKET:', process.env.AWS_S3_BUCKET ? '✓ Configurado' : '✗ Faltante');"
```

## Estructura de S3

Las imágenes se guardarán en S3 con esta estructura:
```
s3://tu-bucket/
  └── kyc/
      └── {userId}/
          ├── document-front.jpg
          ├── document-back.jpg
          └── selfie.jpg
```

## Permisos de IAM en AWS

Tu usuario de AWS necesita estos permisos en S3:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject"
      ],
      "Resource": "arn:aws:s3:::tu-bucket/kyc/*"
    }
  ]
}
```

