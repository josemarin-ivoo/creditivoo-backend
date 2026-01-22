import { PartialPayment } from "@prisma/client";

export function paymentExportMapper(p: any) {
  const exportData: Record<string, any> = {
    "ID de Pago": String(p.id),
    "ID de Compra": String(p.purchase?.id),
    "Fecha límite de Pago": new Date(p.paymentDate).toLocaleDateString("es-VE"),
    "Fecha de Pago": p.paidAt
      ? new Date(p.paidAt).toLocaleDateString("es-VE")
      : "N/A",
    Monto: String(p.amount.toFixed(2)),
    Estado: String(statusMap[p.status]),
    Cliente: p.user ? `${p.user.name} ${p.user.lastname}` : "N/A",
    "Cédula Cliente": p.user?.document ?? "N/A",
    "Email Cliente": p.user?.email ?? "N/A",
    "Teléfono Cliente": p.user?.phone ?? "N/A",
    "Teléfono opcional Cliente": p.user?.secondaryPhone ?? "N/A",
    "Método de Pago": p.paymentReference?.paymentMethodTenant?.name ?? "N/A",
    Referencia:
      p.paymentReference?.paymentData
        ?.map((d: any) => `${d.field}: ${d.value}`)
        .join(", ") ?? "N/A",
    Tienda: p.paymentReference?.store?.name ?? "N/A",
    "Actualizado Por": p.updatedBy
      ? `${p.updatedBy.name} ${p.updatedBy.lastname}`
      : "N/A",
    Sucursal: p.branch?.name ?? "N/A",
  };

  if (p.partialPayments?.length > 0) {
    p.partialPayments.forEach((pp: any, index: number) => {
      const i = index + 1;
      exportData[`Monto Abono ${i}`] = String(pp.amount.toFixed(2));
      exportData[`Fecha Abono ${i}`] = new Date(
        pp.paymentDate
      ).toLocaleDateString("es-VE");
      exportData[`Método de Pago Abono ${i}`] =
        pp.paymentReference?.paymentMethodTenant?.name ?? "N/A";
      exportData[`Referencia Abono ${i}`] =
        pp.paymentReference?.paymentData
          ?.map((d: any) => `${d.field}: ${d.value}`)
          .join(", ") ?? "N/A";
    });
  }

  return exportData;
}

export const statusMap: Record<string, string> = {
  SCHEDULED: "Programado",
  PENDING: "Pendiente",
  PENDING_CONFIRMATION: "Pendiente Confirmación",
  COMPLETED: "Completado",
  FAILED: "Fallido",
  PASS_DUE: "Vencido",
};
