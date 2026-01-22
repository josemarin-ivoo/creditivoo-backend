import { DeviceRegisteredStatus } from "@prisma/client";

const statusMap: Record<DeviceRegisteredStatus, string> = {
  ACTIVE: "Activo",
  INACTIVE: "Inactivo",
  LOCKED: "Bloqueado",
  UNREGISTERED: "No Registrado",
  DEPROVISIONED_BY_ADMIN: "Desaprovisionado por admin",
  COMPLETED: "Completado",
};

export function registeredDeviceExportMapper(d: any) {
  return {
    "ID": d.randomId ?? "N/A",
    "Fecha de Registro": d.createdAt
      ? new Date(d.createdAt).toLocaleDateString("es-VE")
      : "N/A",
    "Android ID": d.androidId ?? "N/A",
    "Marca": d.brand ?? "N/A",
    "Modelo": d.model ?? "N/A",
    "IMEI": d.imei ?? "N/A",
    "Último Estado": d.status ? String(statusMap[d.status as DeviceRegisteredStatus]) : "N/A",
    "Última Conexión": d.lastConnectedAt
      ? new Date(d.lastConnectedAt).toLocaleString("es-VE")
      : "N/A",
    "Cliente": d.user ? `${d.user.name} ${d.user.lastname ?? ""}` : "N/A",
    "Cédula Cliente": d.user?.document ?? "N/A",
    "Email Cliente": d.user?.email ?? "N/A",
    "Sucursal": d.branch?.name ?? "N/A",
    "ID de Compra": d.purchaseId ? String(d.purchaseId) : "N/A",
  };
}
