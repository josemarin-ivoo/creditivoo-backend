import { Inventory } from "@prisma/client";
import { InventoryModel } from "@models/InventoryModel";
import { PaginationRequest } from "@requests/pagination-request";
import {
  PaginationResponse,
  PaginationResponseMapper,
} from "@response/PaginationMapper";
import { PaymentModel } from "@models/PaymentModel";
 import { ProductUnitModel } from "@models/ProductUnitModel";

 import { InventoryRepository } from "./inventory.repository";
import {PaymentRepository} from "../payment/payment.repository";
 const productUnitModel = new ProductUnitModel();

export class InventoryService {
  public static async getAllInventory(
    tenantId: number | null,
    page: number,
    pageSize: number,
    branchId?: number | null
  ): Promise<PaginationResponse<Inventory>> {
    const pagination = new PaginationRequest(page, pageSize);
    const total = await InventoryRepository.countInventory(tenantId, branchId || undefined);
    const data = await InventoryRepository.getAllInventory(
      tenantId,
      pagination.skip,
      pagination.take,
      branchId || undefined
    );
    return PaginationResponseMapper.map(
      data,
      pagination.page,
      pagination.pageSize,
      total
    );
  }

  public static async createInventory(data: any): Promise<Inventory> {
    try {
      const { deviceId, tenantId, quantity, unitCost , branchId } = data;

      const newInventoryData = {
        deviceId,
        status: "IN_STOCK",
        availability: "AVAILABLE",
        quantity,
        unitCost,
        metadata: { color: "black", size: "large" },
        tenantId,
        branchId: branchId || null
      };
      const newInventory =
        await InventoryRepository.createInventory(newInventoryData);
      return newInventory;
    } catch (error: any) {
      console.log(error);
      throw new Error(error.message);
    }
  }

  public static async createInventoryProduct(data: any): Promise<Inventory> {
    const { productId, tenantId, quantity, unitCost } = data;
    const newInventoryData = {
      productId,
      status: "IN_STOCK",
      availability: "AVAILABLE",
      quantity,
      unitCost,
      tenantId,
    };
    const newInventory =
      await InventoryRepository.createInventoryProduct(newInventoryData);
    return newInventory;
  }

  public static async updateInventory(
    id: string,
    quantity: number,
    unitCost: number
  ): Promise<Inventory> {
    const inventory = await InventoryRepository.updateInventory(
      id,
      quantity,
      unitCost
    );
    return inventory;
  }

  public static async getInventoryById(id: string): Promise<Inventory | null> {
    const inventory = await InventoryRepository.getInventoryById(id);
    return inventory;
  }

  public static async getInventorySummary(tenantId: number): Promise<any> {
    try {
      const totalProductInStock =
        await productUnitModel.countActiveUnitsByTenant(tenantId);
      const totalProductSold =
        await productUnitModel.countSoldUnitsByTenant(tenantId);

      const totalInvestment =
        await InventoryRepository.calculateTotalInvestmentByTenant(tenantId);
      const totalReceivable =
        await PaymentRepository.calculateTotalReceivableByTenant(tenantId);

      return {
        totalProductInventoryUnits: totalProductInStock,
        totalProductSoldUnits: totalProductSold,
        totalInventoryUnits: totalProductInStock,
        totalSoldUnits: totalProductSold,
        totalInvestment: totalInvestment,
        totalReceivable: totalReceivable.toNumber(),
      };
    } catch (error: any) {
      console.log(error);
      throw new Error(`Error calculating inventory summary: ${error.message}`);
    }
  }

  public static async softDeleteInventory(id: number): Promise<Inventory | null> {
    try {
      const inventory = await InventoryRepository.softDeleteInventory(id);
      return inventory;
    } catch (error) {
      console.error("Error in softDeleteInventory:", error);
      throw new Error("Failed to soft delete inventory");
    }
  }
}
