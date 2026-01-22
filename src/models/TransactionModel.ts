import { Prisma } from "@prisma/client";
import prisma from "../prisma/client";

export class TransactionModel {
  async createTransaction(
    tx: any, // Usar el cliente de transacción
    userId: number,
    amount: Prisma.Decimal,
    type: any,
    description: string
  ): Promise<any> {
    return (tx as any).transaction.create({
      data: {
        userId: userId,
        type,
        amount,
        description,
      },
    });
  }

  async getTransactionsByUserId(userId: number): Promise<any[]> {
    return (prisma as any).transaction.findMany({
      where: { userId: userId },
    });
  }
}
