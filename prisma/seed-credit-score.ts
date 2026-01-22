import prisma from "../src/prisma/client";

/**
 * Seed Credit Score Config (Nivel 1 segmentation)
 * This function can be run independently to seed only the credit score configuration
 */
async function seedCreditScoreConfig() {
  console.log("💳 Seeding Credit Score Config (Nivel 1)...");

  const nivel1ScoreRanges = [
    {
      min: 150,
      max: 250,
      creditAmount: 100,
      level: 1,
      riskLevel: "Muy Alto",
      label: "Nivel 1 - Muy Alto",
    },
    {
      min: 251,
      max: 400,
      creditAmount: 125,
      level: 1,
      riskLevel: "Alto",
      label: "Nivel 1 - Alto",
    },
    {
      min: 401,
      max: 650,
      creditAmount: 160,
      level: 1,
      riskLevel: "Moderado",
      label: "Nivel 1 - Moderado",
    },
    {
      min: 651,
      max: 800,
      creditAmount: 180,
      level: 1,
      riskLevel: "Bajo",
      label: "Nivel 1 - Bajo",
    },
    {
      min: 801,
      max: 950,
      creditAmount: 200,
      level: 1,
      riskLevel: "Muy bajo",
      label: "Nivel 1 - Muy bajo",
    },
  ];

  const existingCreditScoreConfig = await prisma.creditScoreConfig.findFirst({
    orderBy: { updatedAt: "desc" },
  });

  if (existingCreditScoreConfig) {
    await prisma.creditScoreConfig.update({
      where: { id: existingCreditScoreConfig.id },
      data: {
        scoreRanges: nivel1ScoreRanges as any,
        isEnabled: true,
        defaultCreditAmount: 0,
        notes: "Seed inicial: Nivel 1 - segmentación de linea de crédito",
      },
    });
    console.log("✅ Credit Score Config updated successfully!");
  } else {
    await prisma.creditScoreConfig.create({
      data: {
        scoreRanges: nivel1ScoreRanges as any,
        isEnabled: true,
        defaultCreditAmount: 0,
        notes: "Seed inicial: Nivel 1 - segmentación de linea de crédito",
      },
    });
    console.log("✅ Credit Score Config created successfully!");
  }
}

// Run the seed function
async function main() {
  try {
    await seedCreditScoreConfig();
  } catch (error) {
    console.error("❌ Error seeding Credit Score Config:", error);
    throw error;
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });


