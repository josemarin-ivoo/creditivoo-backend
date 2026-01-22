import { Prisma, Product } from "@prisma/client";
import {
  PaginationResponse,
  PaginationResponseMapper,
} from "@response/PaginationMapper";
import { PaginationRequest } from "@requests/pagination-request";
import { ProductModel } from "@models/ProductModel";
import { ProductPriceModel } from "@models/ProductPriceModel";
import * as XLSX from "xlsx";
import { ProductDeviceImportModel } from "@models/ProductDeviceImportModel";
import { ProductUnitModel } from "@models/ProductUnitModel";
import { InventoryModel } from "@models/InventoryModel";
import { BrandModel } from "@models/BrandModel";
import { CategoryModel } from "@models/CategoryModel";

const productModel = new ProductModel();
const productPriceModel = new ProductPriceModel();
const productDeviceImportModel = new ProductDeviceImportModel();
const productUnitModel = new ProductUnitModel();
const inventoryModel = new InventoryModel();
const brandModel = new BrandModel();
const categoryModel = new CategoryModel();

export class ProductService {
  static async getAllProducts(
    page: number,
    pageSize: number,
  ): Promise<PaginationResponse<Product>> {
    const pagination = new PaginationRequest(page, pageSize);

    const total = await productModel.countProducts();
    const data = await productModel.getAllProducts(
      pagination.skip,
      pagination.take,
    );

    return PaginationResponseMapper.map(
      data,
      pagination.page,
      pagination.pageSize,
      total
    );
  }

  static async getProductById(id: number): Promise<Product | null> {
    return productModel.getProductById(id);
  }

  static async importProducts(
    tenantId: number,
    file: Express.Multer.File,
    userId: number
  ): Promise<any> {
    if (!file) throw new Error("No file uploaded");
    let workbook, sheetName, sheet, excelData;
    try {
      workbook = XLSX.read(file.buffer, { type: "buffer" });
      sheetName = workbook.SheetNames[0];
      if (!sheetName) throw new Error("El archivo no contiene hojas válidas.");
      sheet = workbook.Sheets[sheetName];
      if (!sheet) throw new Error("El archivo no contiene una tabla válida.");
      excelData = XLSX.utils.sheet_to_json(sheet);
    } catch (err: any) {
      if (
        err.message?.includes("Invalid HTML: could not find <table>") ||
        err.message?.toLowerCase().includes("table")
      ) {
        throw new Error(
          "El archivo no es un Excel válido o no contiene una tabla."
        );
      }
      throw err;
    }

    // Nueva validación flexible y case-insensitive
    const requiredColumns = ["UPC", "ID", "NOMBRE", "DESCRIPCION", "STOCK"];
    const priceColumns = ["PRECIO US$", "PRECIO"];

    if (!excelData.length) throw new Error("El archivo está vacío");

    const fileColumnsRaw = Object.keys(excelData[0] as object);
    const fileColumns = fileColumnsRaw.map((col) => col.toUpperCase());

    const missing = requiredColumns.filter((col) => !fileColumns.includes(col));
    const hasPrice = priceColumns.some((col) => fileColumns.includes(col));
    const extra = fileColumns.filter(
      (col) =>
        !requiredColumns.includes(col) &&
        !priceColumns.includes(col) &&
        col !== "IMAGEN"
    );

    if (missing.length > 0 || !hasPrice || extra.length > 0) {
      let msg = "";
      if (missing.length > 0) msg += `Faltan: [${missing.join(", ")}]. `;
      if (!hasPrice) msg += `Debe existir la columna PRECIO US$ o PRECIO. `;
      if (extra.length > 0) msg += `Extras: [${extra.join(", ")}].`;
      throw new Error(`Las columnas del archivo no son válidas. ${msg}`);
    }

    const columnMap: Record<string, string> = {};
    fileColumnsRaw.forEach((col, idx) => {
      columnMap[fileColumns[idx]] = col;
    });

    const importedProducts = excelData.map((rowRaw) => {
      const row = rowRaw as Record<string, any>;
      return {
        upc: row[columnMap["UPC"]],
        id: row[columnMap["ID"]],
        nombre: row[columnMap["NOMBRE"]],
        descripcion: row[columnMap["DESCRIPCION"]],
        stock: row[columnMap["STOCK"]],
        precio: row[columnMap["PRECIO US$"]] ?? row[columnMap["PRECIO"]],
        imagen: columnMap["IMAGEN"] ? row[columnMap["IMAGEN"]] : undefined,
      };
    });

    const productDeviceImport =
      await productDeviceImportModel.createProductDeviceImport({
        tenantId,
        fileName: file.originalname,
        userId,
      });

    // Get default brand and category for imported products
    const defaultBrand = await ProductService.getOrCreateDefaultBrand(tenantId);
    const defaultCategory = await ProductService.getOrCreateDefaultCategory(tenantId);

    for (const importProduct of importedProducts) {
      const productData = {
        uniqueImportId: importProduct.upc,
        secondaryImportId: importProduct.id,
        name: importProduct.nombre,
        description: importProduct.descripcion,
        isActive: true,
        isDeleted: false,
        haveUnits: importProduct.stock > 0,
        is_imported: true,
        productDeviceImportId: productDeviceImport.id,
        createdAt: new Date(),
        updatedAt: new Date(),
        tenantId,
        categoryId: defaultCategory.id,
        brandId: defaultBrand.id,
      } as any;

      const newProduct =
        await productModel.createImportedProductIfNotExistsByUniqueImportOrSecondaryImportId(
          productData.uniqueImportId,
          productData,
          productData.secondaryImportId,
          tenantId
        );

      if (newProduct) {
        const productId = newProduct.id;
        const newStock = Number(importProduct.stock);

        // Create or update inventory record
        const inventoryData = {
          productId: productId,
          tenantId: newProduct.tenantId,
          quantity: newStock,
          status: newStock > 0 ? "IN_STOCK" : "SOLD",
          availability: newStock > 0 ? "AVAILABLE" : "NOT_AVAILABLE",
          unitCost: new Prisma.Decimal(importProduct.precio || 0),
          isDeleted: false,
        };

        // Check if inventory already exists for this product
        const existingInventory =
          await inventoryModel.findInventoryByProductId(productId);

        if (existingInventory) {
          await inventoryModel.updateInventoryByProductId(productId, {
            quantity: newStock,
            status: newStock > 0 ? "IN_STOCK" : "SOLD",
            availability: newStock > 0 ? "AVAILABLE" : "NOT_AVAILABLE",
            unitCost: new Prisma.Decimal(importProduct.precio || 0),
          });
        } else {
          // Create new inventory record with the actual stock quantity
          await inventoryModel.createInventoryProduct(inventoryData);
        }

        // Now sync ProductUnits to match the stock (this will handle the difference)
        const currentUnits =
          await productUnitModel.getActiveUnitsByProductId(productId);
        const currentCount = currentUnits.length;

        if (newStock > currentCount) {
          for (let i = 0; i < newStock - currentCount; i++) {
            await productUnitModel.createProductUnit({
              productId,
              tenantId: newProduct.tenantId,
              status: "IN_STOCK",
              availability: "AVAILABLE",
              isDeleted: false,
            });
          }
        } else if (newStock < currentCount) {
          const unitsToDelete = currentUnits
            .slice(0, currentCount - newStock)
            .map((u) => u.id);
          if (unitsToDelete.length > 0) {
            await productUnitModel.softDeleteUnitsByIds(unitsToDelete);
          }
        }

        // Soft-delete all existing prices for this product
        await productPriceModel.softDeleteDevicePricesByProductId(
          newProduct.id
        );

        // Create new price with the Excel value
        await productPriceModel.createProductPrice({
          productId: newProduct.id,
          price: new Prisma.Decimal(importProduct.precio),
          description: `Precio importado`,
          isActive: true,
          isDeleted: false,
        });
      }
    }

    return {
      success: true,
      imported: importedProducts.length,
      productDeviceImport,
    };
  }

  static async createProduct(data: Omit<Product, "id">): Promise<Product | null> {
    try {
      const { productPrices } = data as any;
      delete (data as any)?.productPrices;

      const product = await productModel.createProduct(data);

      if (productPrices && productPrices.length > 0) {
        const mappedPrices = productPrices.map((price: any) => ({
          isActive: price.isActive,
          price: new Prisma.Decimal(price.price),
          productId: product.id,
          description: price.description,
        }));

        await productPriceModel.createBulkProductPrice(mappedPrices);
      }

      const updatedProduct = await productModel.getProductById(product.id);
      return updatedProduct;
    } catch (error: any) {
      throw new Error(error);
    }
  }

  static async updateProduct(id: number, data: Partial<Product>): Promise<any> {
    try {
      const { productPrices } = data as any;

      delete (data as any)?.productPrices;

      if (productPrices && productPrices.length > 0) {
        await productPriceModel.softDeleteDevicePricesByProductId(id);

        const mappedPrices = productPrices.map((price: any) => ({
          isActive: price.isActive,
          price: new Prisma.Decimal(price.price),
          productId: id,
        }));

        await productPriceModel.createBulkProductPrice(mappedPrices);
      }

      return productModel.updateProduct(id, data);
    } catch (error) {
      console.error("Error updating product:", error);
      throw error;
    }
  }

  static async deleteProduct(id: number): Promise<Product | null> {
    return await productModel.deleteProduct(id);
  }

  static async softDeleteProduct(id: number): Promise<Product | null> {
    return await productModel.softDeleteProduct(id);
  }

  private static async getOrCreateDefaultBrand(tenantId: number): Promise<any> {
    const defaultBrandName = "Productos Importados";
    const existingBrands = await brandModel.getAllBrands(0, 1000, tenantId);
    let defaultBrand = existingBrands.find(
      (brand) => brand.name.toLowerCase() === defaultBrandName.toLowerCase()
    );

    if (!defaultBrand) {
      defaultBrand = await brandModel.createBrand({
        name: defaultBrandName,
        description: "Marca por defecto para productos importados",
        tenantId: tenantId,
        isActive: true,
        categoryIds: [],
      } as any);
    }

    return defaultBrand;
  }

  private static async getOrCreateDefaultCategory(tenantId: number): Promise<any> {
    const defaultCategoryName = "Importados";
    const existingCategories = await categoryModel.findAll(tenantId, 0, 1000);
    let defaultCategory = existingCategories.find(
      (category) =>
        category.name.toLowerCase() === defaultCategoryName.toLowerCase()
    );

    if (!defaultCategory) {
      defaultCategory = await categoryModel.create({
        name: defaultCategoryName,
        description: "Categoría por defecto para productos importados",
        tenantId: tenantId,
      });
    }

    return defaultCategory;
  }
}