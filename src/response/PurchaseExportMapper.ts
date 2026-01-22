import { PurchaseStatus } from "@prisma/client";

export function purchaseExportMapper(p: any) {
  return {
    "ID de Compra": String(p.id),
    "Fecha de Compra": new Date(p.createdAt).toLocaleDateString("es-VE"),
    "Monto Total": p.totalAmount ? String(p.totalAmount.toFixed(2)) : "N/A",
    "Monto Inicial": p.initialPayment
      ? String(p.initialPayment.toFixed(2))
      : "N/A",
    "Monto Financiado":
      p.totalAmount && p.initialPayment
        ? String((Number(p.totalAmount) - Number(p.initialPayment)).toFixed(2))
        : "N/A",
    Cliente: p.user ? `${p.user.name} ${p.user.lastname ?? ""}` : "N/A",
    "Cédula Cliente": p.user?.document ?? "N/A",
    "Email Cliente": p.user?.email ?? "N/A",
    "Teléfono Cliente": p.user?.phone ?? "N/A",
    "Teléfono opcional Cliente": p.user?.secondaryPhone ?? "N/A",
    Vendedor: p.sellerName
      ? `${p.sellerName} ${p.sellerLastName ?? ""}`
      : "N/A",
    Tienda: p.store?.name ?? "N/A",
    Sucursal: p.branch?.name ?? "N/A",
    IMEI: p.imei ?? "N/A",
    Dispositivo: p.device?.name ?? "N/A",
    Producto: p.product?.name ?? "N/A",
  };
}
