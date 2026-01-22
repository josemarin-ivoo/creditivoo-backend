// scripts/generatePrismaTypes.ts
import { existsSync, mkdirSync, writeFileSync } from "fs";
import { join } from "path";
import { getDMMF } from "@prisma/sdk";
import { format } from "prettier";

const schemaPath = join(__dirname, "../prisma/schema.prisma");

async function generatePrismaTypes() {
  const dmmf = await getDMMF({ datamodelPath: schemaPath });
  const typesDirPath = join(__dirname, "../src/types");
  const typesFilePath = join(typesDirPath, "prismaTypes.ts");

  // Ensure the directory exists
  if (!existsSync(typesDirPath)) {
    mkdirSync(typesDirPath, { recursive: true });
  }

  let content = "";

  // Generate enums
  dmmf.datamodel.enums.forEach((enumItem) => {
    content += `export enum ${enumItem.name} {\n`;
    enumItem.values.forEach((value) => {
      content += `  ${typeof value === "object" ? value.name : value} = '${typeof value === "object" ? value.name : value}',\n`;
    });
    content += `}\n\n`;
  });

  // Generate models
  dmmf.datamodel.models.forEach((model) => {
    content += `export type ${model.name} = {\n`;
    model.fields.forEach((field) => {
      content += `  ${field.name}: ${mapFieldType(field)},\n`;
    });
    content += `}\n\n`;
  });

  content = await format(content, { parser: "typescript" });

  writeFileSync(typesFilePath, content);
  console.log(`Prisma types generated at ${typesFilePath}`);
}

function mapFieldType(field: any): string {
  if (field.isList) {
    return `${getFieldType(field)}[]`;
  }
  return getFieldType(field);
}

function getFieldType(field: any): string {
  if (field.kind === "scalar") {
    return mapScalarType(field.type);
  }
  if (field.kind === "enum") {
    return field.type;
  }
  if (field.kind === "object") {
    return field.type;
  }
  return "any";
}

function mapScalarType(type: string): string {
  switch (type) {
    case "String":
      return "string";
    case "Int":
      return "number";
    case "Float":
      return "number";
    case "Boolean":
      return "boolean";
    case "DateTime":
      return "Date";
    case "Json":
      return "any";
    default:
      return "any";
  }
}

generatePrismaTypes().catch((error) => {
  console.error("Error generating Prisma types:", error);
  process.exit(1);
});
