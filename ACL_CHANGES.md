# Cambios en el Sistema ACL (Access Control List)

## 📋 Resumen de Cambios

### Antes (Sistema Anterior)

- Modelo `Permission` separado con campos booleanos: `view`, `create`, `edit`, `delete`
- Estructura compleja: `AccessControl` → `Permission` (relación 1:1)
- Necesitaba hacer joins para obtener permisos

### Ahora (Sistema Nuevo)

- **Estructura simplificada**: `AccessControl` tiene directamente un array `actions: String[]`
- **ACL retornado automáticamente** en el endpoint `/api/auth/me` para usuarios no-CUSTOMER
- **Formato simple**: Objeto con `screenName` como key y array de acciones como valor

---

## 🔄 Cambios en el Backend

### 1. Schema de Prisma

```prisma
// ANTES
model AccessControl {
  screenName ScreenName
  permissionId Int
  permission Permission
}

model Permission {
  view Boolean
  create Boolean
  edit Boolean
  delete Boolean
}

// AHORA
model AccessControl {
  screenName ScreenName
  actions String[] // ["view", "create", "edit", "delete"]
}
```

### 2. Endpoint `/api/auth/me`

- **Retorna ACL automáticamente** solo para usuarios que NO sean `CUSTOMER`
- El ACL viene en el objeto de respuesta del usuario

---

## 📡 Cómo Funciona para el Cliente (Frontend)

### 1. Obtener el ACL

El ACL se obtiene automáticamente al llamar al endpoint `/api/auth/me`:

```typescript
// Ejemplo: GET /api/auth/me
const response = await fetch("/api/auth/me", {
  headers: {
    Authorization: `Bearer ${token}`,
  },
});

const user = await response.json();

// El ACL solo existe para usuarios no-CUSTOMER
if (user.acl) {
  console.log("ACL del usuario:", user.acl);
}
```

### 2. Estructura de la Respuesta

#### Para usuarios CUSTOMER:

```json
{
  "id": 1,
  "name": "Juan",
  "email": "juan@example.com",
  "role": "CUSTOMER"
  // ... otros campos
  // NO incluye campo "acl"
}
```

#### Para usuarios ADMIN/SUPER_ADMIN/SALES (con CustomRole):

```json
{
  "id": 2,
  "name": "Admin",
  "email": "admin@example.com",
  "role": "ADMIN",
  // ... otros campos
  "acl": {
    "HOME": ["view"],
    "DEVICES": ["view", "create", "edit"],
    "USERS": ["view", "create", "edit", "delete"],
    "INVENTORY": ["view", "create"],
    "PAYMENTS": ["view", "edit"],
    "BRANDS": ["view", "create", "edit", "delete"]
  }
}
```

### 3. Screen Names Disponibles

Los screen names posibles son:

- `HOME`, `TENANTS`, `ADD_TENANT`
- `LICENSES`, `ADD_LICENSE`, `TENANT_LICENSE`, `ADD_TENANT_LICENSE`
- `BRANDS`, `ADD_BRAND`
- `DEVICES`, `ADD_DEVICE`
- `INVENTORY`, `ADD_INVENTORY`
- `PURCHASE`, `ADD_PURCHASE`
- `PAYMENT_METHODS`, `ADD_PAYMENT_METHOD`
- `PAYMENTS`
- `FINANCING`, `ADD_FINANCING`
- `EXCHANGE_RATE`
- `CLIENTS`, `USERS`, `ADD_ADMIN`
- `ROLES`, `ADD_ROLE`
- `BRANCHES`, `ADD_BRANCH`, `EDIT_BRANCH`
- `CATEGORIES`, `ADD_CATEGORY`, `EDIT_CATEGORY`
- `TERMS_AND_CONDITIONS`, `ADD_TERMS_AND_CONDITIONS`, `EDIT_TERMS_AND_CONDITIONS`
- `REGISTERED_DEVICES`, `ADD_REGISTERED_DEVICE`, `EDIT_REGISTERED_DEVICE`
- `PRODUCTS`, `ADD_PRODUCT`, `EDIT_PRODUCT`
- `SUB_CATEGORIES`, `ADD_SUB_CATEGORY`, `EDIT_SUB_CATEGORY`
- `STORES`
- `PURCHASE_SIMULATION`
- `CREDIT_SCORES`
- `PLAN_GROUP`, `ADD_PLAN_GROUP`, `EDIT_PLAN_GROUP`

### 4. Acciones Disponibles

Las acciones posibles son:

- `"view"` - Ver/leer
- `"create"` - Crear
- `"edit"` - Editar
- `"delete"` - Eliminar

---

## 💻 Ejemplos de Uso en el Frontend

### Ejemplo 1: Verificar si puede ver una pantalla

```typescript
function canViewScreen(user: User, screenName: string): boolean {
  // Si es CUSTOMER, no tiene ACL
  if (!user.acl) {
    return false;
  }

  // Verificar si tiene acceso a la pantalla
  const screenActions = user.acl[screenName];
  return screenActions?.includes("view") ?? false;
}

// Uso
if (canViewScreen(user, "DEVICES")) {
  // Mostrar pantalla de dispositivos
}
```

### Ejemplo 2: Verificar si puede crear

```typescript
function canCreate(user: User, screenName: string): boolean {
  if (!user.acl) return false;
  return user.acl[screenName]?.includes('create') ?? false;
}

// Uso
{canCreate(user, 'DEVICES') && (
  <Button onClick={handleCreateDevice}>
    Crear Dispositivo
  </Button>
)}
```

### Ejemplo 3: Verificar si puede editar

```typescript
function canEdit(user: User, screenName: string): boolean {
  if (!user.acl) return false;
  return user.acl[screenName]?.includes('edit') ?? false;
}

// Uso
{canEdit(user, 'DEVICES') && (
  <Button onClick={handleEditDevice}>
    Editar
  </Button>
)}
```

### Ejemplo 4: Verificar si puede eliminar

```typescript
function canDelete(user: User, screenName: string): boolean {
  if (!user.acl) return false;
  return user.acl[screenName]?.includes('delete') ?? false;
}

// Uso
{canDelete(user, 'DEVICES') && (
  <Button onClick={handleDeleteDevice} variant="danger">
    Eliminar
  </Button>
)}
```

### Ejemplo 5: Hook de React para ACL

```typescript
import { useAuth } from './hooks/useAuth';

function useACL() {
  const { user } = useAuth();

  const hasPermission = (screenName: string, action: string): boolean => {
    if (!user?.acl) return false;
    return user.acl[screenName]?.includes(action) ?? false;
  };

  return {
    canView: (screenName: string) => hasPermission(screenName, 'view'),
    canCreate: (screenName: string) => hasPermission(screenName, 'create'),
    canEdit: (screenName: string) => hasPermission(screenName, 'edit'),
    canDelete: (screenName: string) => hasPermission(screenName, 'delete'),
    acl: user?.acl ?? {},
  };
}

// Uso en componente
function DevicesPage() {
  const { canView, canCreate, canEdit, canDelete } = useACL();

  if (!canView('DEVICES')) {
    return <AccessDenied />;
  }

  return (
    <div>
      <h1>Dispositivos</h1>
      {canCreate('DEVICES') && (
        <Button onClick={handleCreate}>Crear</Button>
      )}
      {devices.map(device => (
        <div key={device.id}>
          {device.name}
          {canEdit('DEVICES') && (
            <Button onClick={() => handleEdit(device.id)}>Editar</Button>
          )}
          {canDelete('DEVICES') && (
            <Button onClick={() => handleDelete(device.id)}>Eliminar</Button>
          )}
        </div>
      ))}
    </div>
  );
}
```

### Ejemplo 6: Proteger rutas

```typescript
// React Router
function ProtectedRoute({
  children,
  screenName,
  requiredAction = 'view'
}: {
  children: React.ReactNode;
  screenName: string;
  requiredAction?: string;
}) {
  const { user } = useAuth();

  if (!user?.acl) {
    return <Navigate to="/unauthorized" />;
  }

  const hasAccess = user.acl[screenName]?.includes(requiredAction) ?? false;

  if (!hasAccess) {
    return <Navigate to="/unauthorized" />;
  }

  return <>{children}</>;
}

// Uso
<Route
  path="/devices"
  element={
    <ProtectedRoute screenName="DEVICES" requiredAction="view">
      <DevicesPage />
    </ProtectedRoute>
  }
/>
```

### Ejemplo 7: TypeScript Types

```typescript
// types/user.ts
export type ScreenName =
  | "HOME"
  | "DEVICES"
  | "USERS"
  | "INVENTORY"
  | "PAYMENTS";
// ... todos los screen names

export type Action = "view" | "create" | "edit" | "delete";

export type ACL = Record<ScreenName, Action[]>;

export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  acl?: ACL; // Opcional, solo para no-CUSTOMER
  // ... otros campos
}
```

---

## ✅ Ventajas del Nuevo Sistema

1. **Más Simple**: No necesita hacer múltiples queries o joins
2. **Más Rápido**: El ACL viene directamente en la respuesta de `/me`
3. **Más Flexible**: Fácil de extender con nuevas acciones si es necesario
4. **Mejor UX**: El frontend puede decidir qué mostrar/ocultar inmediatamente
5. **Menos Código**: Menos complejidad en el backend y frontend

---

## 🔧 Migración de Datos

Los permisos existentes se migran automáticamente:

- Si un `Permission` tenía `view: true, create: true, edit: false, delete: false`
- Se convierte en: `actions: ["view", "create"]`

---

## 📝 Notas Importantes

1. **Solo usuarios no-CUSTOMER tienen ACL**: Los usuarios con rol `CUSTOMER` no recibirán el campo `acl` en la respuesta
2. **El ACL es opcional**: Siempre verificar `if (user.acl)` antes de usarlo
3. **Screen names son case-sensitive**: Usar exactamente los nombres definidos en el enum
4. **Acciones son case-sensitive**: Usar minúsculas: `"view"`, `"create"`, `"edit"`, `"delete"`

---

## 🔐 Cómo Crear y Asignar Permisos a Usuarios

### Flujo General

El sistema funciona con **CustomRoles** que contienen **AccessControls** (permisos). Para dar acceso a un usuario:

1. **Crear un CustomRole** con los permisos deseados
2. **Asignar el CustomRole** al usuario

---

### 1. Crear un CustomRole (Rol Personalizado)

**Endpoint:** `POST /api/roles/custom-roles`

**Headers:**

```
Authorization: Bearer <token>
Content-Type: application/json
```

**Body:**

```json
{
  "tenantId": 1,
  "name": "Editor de Inventario",
  "description": "Puede ver y editar inventario, pero no eliminar",
  "accessControls": [
    {
      "screenName": "HOME",
      "actions": ["view"]
    },
    {
      "screenName": "INVENTORY",
      "actions": ["view", "create", "edit"]
    },
    {
      "screenName": "DEVICES",
      "actions": ["view"]
    },
    {
      "screenName": "PRODUCTS",
      "actions": ["view", "create", "edit"]
    }
  ]
}
```

**Ejemplo con todas las acciones:**

```json
{
  "tenantId": 1,
  "name": "Administrador Completo",
  "description": "Acceso total a todas las pantallas",
  "accessControls": [
    {
      "screenName": "HOME",
      "actions": ["view", "create", "edit", "delete"]
    },
    {
      "screenName": "DEVICES",
      "actions": ["view", "create", "edit", "delete"]
    },
    {
      "screenName": "USERS",
      "actions": ["view", "create", "edit", "delete"]
    }
    // ... más pantallas
  ]
}
```

**Respuesta:**

```json
{
  "id": 5,
  "name": "Editor de Inventario",
  "description": "Puede ver y editar inventario, pero no eliminar",
  "tenantId": 1,
  "accessControls": [
    {
      "id": 10,
      "screenName": "HOME",
      "actions": ["view"],
      "customRoleId": 5
    },
    {
      "id": 11,
      "screenName": "INVENTORY",
      "actions": ["view", "create", "edit"],
      "customRoleId": 5
    }
    // ... más accessControls
  ],
  "createdAt": "2024-01-15T10:30:00Z",
  "updatedAt": "2024-01-15T10:30:00Z"
}
```

---

### 2. Obtener Todos los CustomRoles de un Tenant

**Endpoint:** `GET /api/roles/custom-roles/tenant/:tenantId`

**Headers:**

```
Authorization: Bearer <token>
```

**Ejemplo:**

```bash
GET /api/roles/custom-roles/tenant/1
```

**Respuesta:**

```json
[
  {
    "id": 1,
    "name": "Super Administrador",
    "description": "Acceso completo",
    "accessControls": [...]
  },
  {
    "id": 5,
    "name": "Editor de Inventario",
    "description": "Puede ver y editar inventario",
    "accessControls": [...]
  }
]
```

---

### 3. Obtener un CustomRole Específico

**Endpoint:** `GET /api/roles/custom-roles/:id`

**Headers:**

```
Authorization: Bearer <token>
```

**Ejemplo:**

```bash
GET /api/roles/custom-roles/5
```

---

### 4. Actualizar un CustomRole

**Endpoint:** `PUT /api/roles/custom-roles/:id`

**Headers:**

```
Authorization: Bearer <token>
Content-Type: application/json
```

**Body:**

```json
{
  "tenantId": 1,
  "name": "Editor de Inventario Actualizado",
  "description": "Nueva descripción",
  "accessControls": [
    {
      "screenName": "INVENTORY",
      "actions": ["view", "create", "edit", "delete"] // Ahora también puede eliminar
    },
    {
      "screenName": "DEVICES",
      "actions": ["view", "create"] // Agregado nuevo permiso
    }
  ]
}
```

**Nota:** Al actualizar, se reemplazan TODOS los accessControls. Si quieres mantener algunos, debes incluirlos en el array.

---

### 5. Asignar un CustomRole a un Usuario

**Endpoint:** `PUT /api/users/admin/:id`

**Headers:**

```
Authorization: Bearer <token>
Content-Type: application/json
```

**Body:**

```json
{
  "customRoleId": 5,
  "name": "Juan Pérez",
  "email": "juan@example.com",
  "role": "ADMIN",
  "tenantId": 1
  // ... otros campos del usuario
}
```

**Ejemplo completo:**

```json
{
  "name": "María García",
  "lastname": "García",
  "email": "maria@example.com",
  "phone": "584121234567",
  "role": "SALES",
  "tenantId": 1,
  "customRoleId": 5, // ← Aquí asignas el CustomRole
  "password": "password123"
}
```

**Respuesta:**

```json
{
  "data": {
    "id": 10,
    "name": "María García",
    "email": "maria@example.com",
    "role": "SALES",
    "customRole": {
      "id": 5,
      "name": "Editor de Inventario",
      "accessControls": [...]
    },
    // ... otros campos
  }
}
```

---

### 6. Remover CustomRole de un Usuario

Para remover el CustomRole de un usuario, simplemente no incluyas `customRoleId` o envíalo como `null`:

```json
{
  "customRoleId": null
  // ... otros campos
}
```

O simplemente no incluyas el campo `customRoleId` en la actualización.

---

## 📝 Ejemplos Prácticos

### Ejemplo 1: Crear un Rol "Vendedor" con Permisos Limitados

```typescript
// 1. Crear el CustomRole
const response = await fetch("/api/roles/custom-roles", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    tenantId: 1,
    name: "Vendedor",
    description: "Puede ver y crear ventas, pero no editar o eliminar",
    accessControls: [
      { screenName: "HOME", actions: ["view"] },
      { screenName: "PURCHASE", actions: ["view", "create"] },
      { screenName: "PAYMENTS", actions: ["view"] },
      { screenName: "CLIENTS", actions: ["view"] },
    ],
  }),
});

const newRole = await response.json();
console.log("Rol creado:", newRole.id);

// 2. Asignar el rol a un usuario
await fetch(`/api/users/admin/${userId}`, {
  method: "PUT",
  headers: {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    customRoleId: newRole.id,
    // ... otros campos del usuario
  }),
});
```

### Ejemplo 2: Actualizar Permisos de un Rol Existente

```typescript
// Agregar permiso de "delete" a INVENTORY
const response = await fetch("/api/roles/custom-roles/5", {
  method: "PUT",
  headers: {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    tenantId: 1,
    name: "Editor de Inventario",
    description: "Puede ver, crear, editar y eliminar inventario",
    accessControls: [
      {
        screenName: "INVENTORY",
        actions: ["view", "create", "edit", "delete"], // Agregado 'delete'
      },
      // IMPORTANTE: Incluir todos los otros permisos que quieres mantener
      { screenName: "HOME", actions: ["view"] },
      { screenName: "DEVICES", actions: ["view"] },
    ],
  }),
});
```

### Ejemplo 3: Asignar Múltiples Usuarios al Mismo Rol

```typescript
const roleId = 5; // ID del CustomRole
const userIds = [10, 11, 12]; // IDs de usuarios

for (const userId of userIds) {
  await fetch(`/api/users/admin/${userId}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      customRoleId: roleId,
    }),
  });
}
```

---

## ⚠️ Notas Importantes

1. **Los CustomRoles son por Tenant**: Cada CustomRole pertenece a un tenant específico
2. **Al actualizar un CustomRole, se reemplazan TODOS los permisos**: Debes incluir todos los accessControls que quieres mantener
3. **Un usuario solo puede tener UN CustomRole**: Si asignas un nuevo CustomRole, reemplaza el anterior
4. **Los usuarios CUSTOMER no pueden tener CustomRole**: Solo usuarios ADMIN, SUPER_ADMIN, o SALES
5. **Los permisos se reflejan inmediatamente**: Una vez asignado el CustomRole, el usuario verá el ACL actualizado en `/api/auth/me`

---

## 🚀 Próximos Pasos

1. **Ejecutar la migración de base de datos** cuando esté disponible
2. **Actualizar el frontend** para usar el nuevo formato de ACL
3. **Probar** que los permisos funcionen correctamente en todas las pantallas
4. **Actualizar documentación** del frontend si es necesario
5. **Crear CustomRoles** según las necesidades de tu organización
6. **Asignar CustomRoles** a los usuarios correspondientes
