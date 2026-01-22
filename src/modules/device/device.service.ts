import {
  Device,
  Prisma,
  InventoryStatus,
  Status,
  DeviceStatus,
} from "@prisma/client";
 import { PaginationRequest } from "@requests/pagination-request";
import {
  PaginationResponse,
  PaginationResponseMapper,
} from "@response/PaginationMapper";
import { DevicePriceModel } from "@models/DevicePriceModel";
import * as XLSX from "xlsx";
import { InventoryModel } from "@models/InventoryModel";
import { BrandModel } from "@models/BrandModel";
import { ProductDeviceImportModel } from "@models/ProductDeviceImportModel";
import { RegisteredDeviceModel } from "@models/RegisteredDeviceModel";
import { DeviceRepository } from "./device.repository";
import { CategoryRepository } from "../category/category.repository";

 const devicePriceModel = new DevicePriceModel();
const productDeviceImportModel = new ProductDeviceImportModel();
const registeredDeviceModel = new RegisteredDeviceModel();
const inventoryModel = new InventoryModel();
const brandModel = new BrandModel();
 
export class DeviceService {
  static async getAllDevices(
    tenantId: number | null,
    page: number,
    pageSize: number,
    branchId?: number
  ): Promise<PaginationResponse<Device>> {
    const pagination = new PaginationRequest(page, pageSize);

    const total = await DeviceRepository.countDevices(tenantId, branchId);
    const data = await DeviceRepository.getAllDevices(
      tenantId,
      pagination.skip,
      pagination.take,
      branchId
    );

    return PaginationResponseMapper.map(
      data,
      pagination.page,
      pagination.pageSize,
      total
    );
  }

  static async validateImeiAvailability(
    imei: string,
    type: "purchase" | "enrollment"
  ): Promise<boolean> {
    if (type === "enrollment") {
      const registeredDevice =
        await registeredDeviceModel.getRegisteredDeviceByImei(imei);
      if (registeredDevice) {
        return false;
      }
      return true;
    }

    return false;
  }

  static async getDeviceById(id: number): Promise<Device | null> {
    if (!id) {
      return null;
    }
    return DeviceRepository.getDeviceById(id);
  }

  static async getDevicesByBrandId(brandId: number): Promise<Device[]> {
    if (!brandId) {
      throw new Error("Brand is required");
    }
    return DeviceRepository.getDevicesByBrandId(brandId);
  }

  static async createDevice(data: Omit<Device, "id">): Promise<Device | null> {
    try {
      const { units, devicePrices } = data as any;
      delete (data as any)?.units;
      delete (data as any)?.devicePrices;

      const device = await DeviceRepository.createDevice(data);

      const mappedPrices = devicePrices.map((price: any) => ({
        isActive: price.isActive,
        price: new Prisma.Decimal(price.price),
        description: price.description,
        deviceId: device.id,
      }));

      await devicePriceModel.createBulkDevicePrice(mappedPrices);

      const defaultPrice = mappedPrices.find((price: any) => price.isActive);
      await DeviceRepository.updateDevice(device.id, { price: defaultPrice.price });

      const updatedDevice = await DeviceRepository.getDeviceById(device.id);
      return updatedDevice;
    } catch (error: any) {
      throw new Error(error);
    }
  }

  static async importDevices(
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

    // Nueva validación flexible y case-insensitive - igual que en productos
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

    const importedDevices = excelData.map((rowRaw: any) => {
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

    const deviceDeviceImport =
      await productDeviceImportModel.createProductDeviceImport({
        tenantId,
        fileName: file.originalname,
        userId,
      });

    // Get default brand and category for imported devices
    const defaultBrand = await this.getOrCreateDefaultBrand(tenantId);
    const defaultCategory = await this.getOrCreateDefaultCategory(tenantId);

    for (const importDevice of importedDevices) {
      const deviceData = {
        uniqueImportId: importDevice.upc,
        secondaryImportId: importDevice.id,
        name: importDevice.nombre,
        description: importDevice.descripcion,
        model_number: importDevice.id,
        price: new Prisma.Decimal(importDevice.precio),
        ram: "N/A",
        color: "N/A",
        brandId: defaultBrand.id,
        categoryId: defaultCategory.id,
        status: DeviceStatus.AVAILABLE,
        is_imported: true,
        productDeviceImportId: deviceDeviceImport.id,
        tenantId,
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any;

      const newDevice =
        await DeviceRepository.createImportedDeviceIfNotExistsByUniqueImportOrSecondaryImportId(
          deviceData.uniqueImportId,
          deviceData,
          deviceData.secondaryImportId,
          tenantId
        );

      if (newDevice) {
        // Handle device prices
        await devicePriceModel.softDeleteDevicePricesByDeviceId(newDevice.id);
        await devicePriceModel.createDevicePrice({
          deviceId: newDevice.id,
          price: new Prisma.Decimal(importDevice.precio),
          description: `Precio importado`,
          isActive: true,
          isDeleted: false,
        });

        // Handle inventory and device units
        const newStock = Number(importDevice.stock);
        const inventoryData = {
          deviceId: newDevice.id,
          tenantId: newDevice.tenantId,
          quantity: newStock,
          status:
            newStock > 0 ? InventoryStatus.IN_STOCK : InventoryStatus.SOLD,
          availability: newStock > 0 ? Status.AVAILABLE : Status.NOT_AVAILABLE,
          unitCost: new Prisma.Decimal(importDevice.precio || 0),
          isDeleted: false,
        };

        const existingInventory = await inventoryModel.findInventoryByDeviceId(
          newDevice.id
        );

        if (existingInventory) {
          await inventoryModel.updateInventoryByDeviceId(newDevice.id, {
            quantity: newStock,
            status:
              newStock > 0 ? InventoryStatus.IN_STOCK : InventoryStatus.SOLD,
            availability:
              newStock > 0 ? Status.AVAILABLE : Status.NOT_AVAILABLE,
            unitCost: new Prisma.Decimal(importDevice.precio || 0),
          });
        } else {
          await inventoryModel.createInventory(inventoryData);
        }
      }
    }

    return {
      success: true,
      imported: importedDevices.length,
      deviceDeviceImport,
    };
  }

  private static async getOrCreateDefaultBrand(tenantId: number): Promise<any> {
    const defaultBrandName = "Dispositivos Importados";
    const existingBrands = await brandModel.getAllBrands(0, 1000, tenantId);
    let defaultBrand = existingBrands.find(
      (brand) => brand.name.toLowerCase() === defaultBrandName.toLowerCase()
    );

    if (!defaultBrand) {
      defaultBrand = await brandModel.createBrand({
        name: defaultBrandName,
        description: "Marca por defecto para dispositivos importados",
        tenantId: tenantId,
        isActive: true,
        categoryIds: [],
      } as any);
    }

    return defaultBrand;
  }

  private static async getOrCreateDefaultCategory(tenantId: number): Promise<any> {
    const defaultCategoryName = "Dispositivos Importados";
    const existingCategories = await CategoryRepository.findAll(tenantId, 0, 1000);
    let defaultCategory = existingCategories.find(
      (category: any) =>
        category.name.toLowerCase() === defaultCategoryName.toLowerCase()
    );

    if (!defaultCategory) {
      defaultCategory = await CategoryRepository.create({
        name: defaultCategoryName,
        description: "Categoría por defecto para dispositivos importados",
        tenantId: tenantId,
      });
    }

    return defaultCategory;
  }

  static async updateDevice(id: number, data: Partial<Device>): Promise<any> {
    try {
      const { devicePrices } = data as any;

      delete (data as any)?.devicePrices;
      delete (data as any)?.inventory;
      delete (data as any)?.available;
      delete (data as any)?.isAvailable;
      delete (data as any)?.branchId;

      if (devicePrices && devicePrices.length > 0) {
        // Delete all existing prices for this device
        await devicePriceModel.softDeleteDevicePricesByDeviceId(id);

        // Create new prices
        const mappedPrices = devicePrices.map((price: any) => ({
          isActive: price.isActive,
          price: new Prisma.Decimal(price.price),
          description: price.description,
          deviceId: id,
        }));

        await devicePriceModel.createBulkDevicePrice(mappedPrices);

        // Set the default price
        const defaultPrice = devicePrices.find((price: any) => price.isActive);
        if (defaultPrice) {
          delete data.price;
          await DeviceRepository.updateDevice(id, { price: defaultPrice.price });
        }
      }

      return DeviceRepository.updateDevice(id, data);
    } catch (error) {
      console.error("Error updating device:", error);
      throw error;
    }
  }

  static async deleteDevice(id: number): Promise<Device | null> {
    try {
      return await DeviceRepository.deleteDevice(id);
    } catch (error: any) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2003"
      ) {
        throw new Error(
          "No se puede eliminar este dispositivo ya que está asociado a compras, unidades de dispositivo o usuarios."
        );
      } else {
        throw new Error(`Error al eliminar dispositivo: ${error.message}`);
      }
    }
  }

  static async softDeleteDevice(id: number): Promise<Device | null> {
    return await DeviceRepository.softDeleteDevice(id);
  }
}
