import prisma from "../../prisma/client";

export class BankIntegrationDataRepository {
  static async findByBankToken(bankToken: string) {
    return prisma.bankIntegrationData.findFirst({
      where: { bankToken },
      include: {
        tenant: true,
      },
    });
  }

  static async findByBankTokenUri(bankTokenUri: string) {
    return prisma.bankIntegrationData.findFirst({
      where: { bankTokenUri },
      include: {
        tenant: true,
      },
    });
  }

  static async findByTenantId(tenantId: number) {
    return prisma.bankIntegrationData.findUnique({
      where: { tenantId },
      include: {
        tenant: true,
      },
    });
  }

  static async create(data: {
    tenantId: number;
    bankToken?: string;
    bankTokenUri?: string;
  }) {
    return prisma.bankIntegrationData.create({
      data: {
        tenantId: data.tenantId,
        bankToken: data.bankToken,
        bankTokenUri: data.bankTokenUri,
      },
      include: {
        tenant: true,
      },
    });
  }

  static async update(
    tenantId: number,
    data: {
      bankToken?: string;
      bankTokenUri?: string;
    }
  ) {
    return prisma.bankIntegrationData.update({
      where: { tenantId },
      data: {
        bankToken: data.bankToken,
        bankTokenUri: data.bankTokenUri,
      },
      include: {
        tenant: true,
      },
    });
  }

  static async upsert(data: {
    tenantId: number;
    bankToken?: string;
    bankTokenUri?: string;
  }) {
    return prisma.bankIntegrationData.upsert({
      where: { tenantId: data.tenantId },
      update: {
        bankToken: data.bankToken,
        bankTokenUri: data.bankTokenUri,
      },
      create: {
        tenantId: data.tenantId,
        bankToken: data.bankToken,
        bankTokenUri: data.bankTokenUri,
      },
      include: {
        tenant: true,
      },
    });
  }
}
