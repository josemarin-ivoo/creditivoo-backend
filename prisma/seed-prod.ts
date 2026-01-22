import {
  DeviceStatus,
  PrismaClient,
  RoleName,
  Currency,
  RateSource,
} from "@prisma/client";

import { roles } from "../data/roles";
import { salesUsers, superAdminDefault } from "../data/users";
import { exchangeRates } from "../data/exchangeRates";
import { banks } from "../data/banks";

import * as bcrypt from "bcryptjs";

import prisma from "../src/prisma/client";

async function main() {
  // Seed roless
  for (const roleData of roles) {
    await prisma.role.upsert({
      where: { name: roleData.name as RoleName },
      update: {},
      create: roleData as any,
    });
  }

  // Seed super admin users
  const superAdminRole = await prisma.role.findUnique({
    where: { name: "SUPER_ADMIN" },
  });

  if (!superAdminRole) {
    throw new Error("SUPER_ADMIN role not found");
  }

  const hashedPassword = await bcrypt.hash(superAdminDefault.password, 10);
  await prisma.user.upsert({
    where: { email: superAdminDefault.email },
    update: {},
    create: {
      ...superAdminDefault,
      password: hashedPassword,
      roleId: superAdminRole.id,
    },
  });

  // Seed Banks
  for (const bankData of banks) {
    await prisma.bank.upsert({
      where: { value: bankData.value }, // Se asegura de no duplicar
      update: {},
      create: bankData,
    });
  }

  // Seed Store Bank Info
  const bankBanplus = await prisma.bank.findUnique({
    where: { value: "0174" }, // Buscamos el banco Banplus por su valor
  });

  if (!bankBanplus) {
    throw new Error("El banco Banplus no fue encontrado");
  }

  await prisma.storeBankInfo.upsert({
    where: { id: 1 }, // Asumimos que hay solo una tienda
    update: {
      phoneNumber: "04242814577",
      rif: "J-000423032",
      bankId: bankBanplus.id, // Asociamos con el banco Banplus
    },
    create: {
      phoneNumber: "04242814577",
      rif: "J-000423032",
      bankId: bankBanplus.id, // Asociamos con el banco Banplus
    },
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
