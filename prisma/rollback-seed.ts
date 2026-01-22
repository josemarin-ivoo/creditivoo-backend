import prisma from "../src/prisma/client";

async function rollback() {
  // Delete Mobile Payment
  await prisma.mobilePayment.deleteMany({});

  // Delete payment
  await prisma.payment.deleteMany({});

  // Delete purchase
  await prisma.purchase.deleteMany({});

  // Delete user device
  await prisma.userDevice.deleteMany({});

  await prisma.productUnits.deleteMany({});

  // Delete devices
  await prisma.device.deleteMany({});

  // Delete brands
  await prisma.brand.deleteMany({});

  // Delete users
  await prisma.user.deleteMany({});

  // Delete roles
  await prisma.role.deleteMany({});

  // Delete financing
  await prisma.financingType.deleteMany({});

  // Delete exchange rates
  await prisma.exchangeRate.deleteMany({});

  //Delete bank info of store
  await prisma.storeBankInfo.deleteMany({});

  //Delete bank data
  await prisma.bank.deleteMany({});
}

rollback()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
