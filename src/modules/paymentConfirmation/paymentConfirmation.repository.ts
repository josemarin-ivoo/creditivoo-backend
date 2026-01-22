import { Prisma } from "@prisma/client";
import { PaymentConfirmation, PaymentConfirmationType } from "@prisma/client";
import prisma from "../../prisma/client";

export class PaymentConfirmationRepository {
  static async create(
    data: {
      type: PaymentConfirmationType;
      purchaseId?: number;
      paymentId?: number;
      control: string;
      estado?: string;
      codigo?: string;
      descripcion?: string;
      monto?: number;
      factura?: string;
      authid?: string;
      referencia?: string;
      rawData?: any;
      tenantId?: number;
      branchId?: number;
    },
    tx?: Prisma.TransactionClient
  ): Promise<PaymentConfirmation> {
    const db = tx || prisma;
    return db.paymentConfirmation.create({
      data: {
        type: data.type,
        purchaseId: data.purchaseId,
        paymentId: data.paymentId,
        control: data.control,
        estado: data.estado,
        codigo: data.codigo,
        descripcion: data.descripcion,
        monto: data.monto !== undefined ? data.monto : undefined,
        factura: data.factura,
        authid: data.authid,
        referencia: data.referencia,
        rawData: data.rawData,
        tenantId: data.tenantId,
        branchId: data.branchId,
      },
    });
  }

  static async findById(id: number): Promise<PaymentConfirmation | null> {
    return prisma.paymentConfirmation.findUnique({
      where: { id },
      include: {
        purchase: true,
        payment: true,
        tenant: true,
        branch: true,
      },
    });
  }

  static async findByPaymentId(
    paymentId: number
  ): Promise<PaymentConfirmation[]> {
    return prisma.paymentConfirmation.findMany({
      where: { paymentId },
      include: {
        purchase: true,
        payment: true,
        tenant: true,
        branch: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  static async findByPurchaseId(
    purchaseId: number
  ): Promise<PaymentConfirmation[]> {
    return prisma.paymentConfirmation.findMany({
      where: { purchaseId },
      include: {
        purchase: true,
        payment: true,
        tenant: true,
        branch: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  static async findByControl(
    control: string
  ): Promise<PaymentConfirmation | null> {
    return prisma.paymentConfirmation.findFirst({
      where: { control },
      include: {
        purchase: true,
        payment: true,
        tenant: true,
        branch: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  static async findAll(): Promise<PaymentConfirmation[]> {
    return prisma.paymentConfirmation.findMany({
      include: {
        purchase: true,
        payment: true,
        tenant: true,
        branch: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  static async update(
    id: number,
    data: Prisma.PaymentConfirmationUpdateInput
  ): Promise<PaymentConfirmation> {
    return prisma.paymentConfirmation.update({
      where: { id },
      data,
    });
  }

  static async delete(id: number): Promise<PaymentConfirmation> {
    return prisma.paymentConfirmation.delete({
      where: { id },
    });
  }
}
