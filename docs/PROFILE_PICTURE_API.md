# API de Foto de Perfil

## Descripción

Este documento describe los endpoints para subir y eliminar fotos de perfil de usuarios. Las fotos se almacenan en S3 y se asocian al usuario en la base de datos.

## Endpoints

### 1. Subir Foto de Perfil

```
POST /api/users/profile-picture
```

#### Autenticación

**Requerida:** Sí

El endpoint requiere un token de autenticación válido en el header:

```
Authorization: Bearer <token>
```

#### Request

**Content-Type:** `multipart/form-data`

**Body:**

- `file` (required): Archivo de imagen (JPEG, PNG, o WebP, máximo 5MB)
- `userId` (optional): ID del usuario (solo para admins, por defecto usa el usuario autenticado)

#### Respuesta Exitosa

**Status Code:** `200 OK`

```json
{
  "message": "Profile picture uploaded successfully",
  "url": "https://s3.amazonaws.com/bucket/profile-pictures/123/profile.jpg",
  "s3Key": "profile-pictures/123/profile.jpg"
}
```

#### Errores

**400 Bad Request:**

```json
{
  "message": "No file uploaded"
}
```

**401 Unauthorized:**

```json
{
  "message": "User not authenticated"
}
```

**403 Forbidden:**

```json
{
  "message": "You can only upload your own profile picture"
}
```

**500 Internal Server Error:**

```json
{
  "message": "Failed to upload profile picture",
  "error": "Error details"
}
```

---

### 2. Eliminar Foto de Perfil

```
DELETE /api/users/profile-picture
```

#### Autenticación

**Requerida:** Sí

#### Request

**Content-Type:** `application/json`

**Body (opcional):**

```json
{
  "userId": 123
}
```

- `userId` (optional): ID del usuario (solo para admins, por defecto usa el usuario autenticado)

#### Respuesta Exitosa

**Status Code:** `200 OK`

```json
{
  "message": "Profile picture deleted successfully"
}
```

#### Errores

**401 Unauthorized:**

```json
{
  "message": "User not authenticated"
}
```

**403 Forbidden:**

```json
{
  "message": "You can only delete your own profile picture"
}
```

**404 Not Found:**

```json
{
  "message": "User does not have a profile picture"
}
```

**500 Internal Server Error:**

```json
{
  "message": "Failed to delete profile picture",
  "error": "Error details"
}
```

## Ejemplos de Uso

### JavaScript/TypeScript (Fetch API)

#### Subir Foto de Perfil

```typescript
async function uploadProfilePicture(
  token: string,
  file: File
): Promise<{ url: string; s3Key: string }> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}/users/profile-picture`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to upload profile picture");
  }

  const result = await response.json();
  return {
    url: result.url,
    s3Key: result.s3Key,
  };
}

// Uso
const fileInput = document.querySelector(
  'input[type="file"]'
) as HTMLInputElement;
if (fileInput.files && fileInput.files[0]) {
  const file = fileInput.files[0];
  const result = await uploadProfilePicture(userToken, file);
  console.log("Foto de perfil subida:", result.url);
}
```

#### Eliminar Foto de Perfil

```typescript
async function deleteProfilePicture(token: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/users/profile-picture`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to delete profile picture");
  }
}

// Uso
await deleteProfilePicture(userToken);
console.log("Foto de perfil eliminada");
```

### React Native (Axios)

```typescript
import axios from "axios";

// Subir foto de perfil
const uploadProfilePicture = async (
  token: string,
  imageUri: string
): Promise<{ url: string; s3Key: string }> => {
  const formData = new FormData();
  formData.append("file", {
    uri: imageUri,
    type: "image/jpeg",
    name: "profile.jpg",
  } as any);

  const response = await axios.post(
    `${API_BASE_URL}/users/profile-picture`,
    formData,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "multipart/form-data",
      },
    }
  );

  return {
    url: response.data.url,
    s3Key: response.data.s3Key,
  };
};

// Eliminar foto de perfil
const deleteProfilePicture = async (token: string): Promise<void> => {
  await axios.delete(`${API_BASE_URL}/users/profile-picture`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
};
```

### React Hook Example

```typescript
import { useState } from "react";

interface UseProfilePictureResult {
  uploading: boolean;
  deleting: boolean;
  error: string | null;
  uploadPicture: (file: File) => Promise<void>;
  deletePicture: () => Promise<void>;
}

const useProfilePicture = (token: string | null): UseProfilePictureResult => {
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const uploadPicture = async (file: File) => {
    if (!token) {
      setError("No authentication token");
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`${API_BASE_URL}/users/profile-picture`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to upload");
      }

      const result = await response.json();
      console.log("Foto de perfil subida:", result.url);
    } catch (err: any) {
      setError(err.message || "Error al subir foto de perfil");
    } finally {
      setUploading(false);
    }
  };

  const deletePicture = async () => {
    if (!token) {
      setError("No authentication token");
      return;
    }

    setDeleting(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/users/profile-picture`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to delete");
      }

      console.log("Foto de perfil eliminada");
    } catch (err: any) {
      setError(err.message || "Error al eliminar foto de perfil");
    } finally {
      setDeleting(false);
    }
  };

  return {
    uploading,
    deleting,
    error,
    uploadPicture,
    deletePicture,
  };
};
```

## Validaciones

### Tipos de Archivo Permitidos

- `image/jpeg`
- `image/jpg`
- `image/png`
- `image/webp`

### Tamaño Máximo

- **5MB** por archivo

### Estructura en S3

Las fotos de perfil se almacenan en S3 con la siguiente estructura:

```
profile-pictures/{userId}/profile.{ext}
```

Ejemplo:

```
profile-pictures/123/profile.jpg
```

## Permisos

- **Usuarios normales**: Solo pueden subir/eliminar su propia foto de perfil
- **Admins (SUPER_ADMIN, ADMIN)**: Pueden subir/eliminar fotos de perfil de cualquier usuario proporcionando `userId` en el body

## Campos en Base de Datos

Después de subir una foto de perfil, el usuario tendrá actualizados los siguientes campos:

- `profilePictureUrl`: URL completa de la foto en S3
- `profilePictureS3Key`: Clave S3 del archivo
- `profilePictureUpdatedAt`: Fecha y hora de última actualización

## Notas Importantes

1. **Reemplazo Automático**: Si el usuario ya tiene una foto de perfil, la anterior se elimina automáticamente de S3 antes de subir la nueva
2. **Archivos Privados**: Las fotos se almacenan como privadas en S3. Para acceder a ellas, usa el endpoint de presigned URLs si es necesario
3. **Formato de Fecha**: `profilePictureUpdatedAt` se guarda en formato ISO 8601
4. **Idempotencia**: Subir múltiples veces reemplaza la foto anterior

## Changelog

- **2024-12-XX**: Endpoints creados para subir y eliminar fotos de perfil
