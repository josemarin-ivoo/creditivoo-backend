import { Store } from "@prisma/client";
import { storeModel } from "@models/StoreModel";
import { PaginationRequest } from "@requests/pagination-request";
import {
  PaginationResponse,
  PaginationResponseMapper,
} from "@response/PaginationMapper";

export class StoreService {
  static async getAllStores(
    page: number,
    pageSize: number,
    tenantId: any
  ): Promise<PaginationResponse<Store>> {
    const pagination = new PaginationRequest(page, pageSize);

    const total = await storeModel.countStores(tenantId);
    const data = await storeModel.getAllStores(
      pagination.skip,
      pagination.take,
      tenantId
    );

    return PaginationResponseMapper.map(
      data,
      pagination.page,
      pagination.pageSize,
      total
    );
  }

  static async getStoreById(id: number): Promise<Store | null> {
    return storeModel.getStoreById(id);
  }

  static async createStore(data: Omit<Store, "id" | "createdAt" | "updatedAt">): Promise<Store> {
    return storeModel.createStore(data);
  }

  static async updateStore(id: number, data: Partial<Store>): Promise<Store> {
    return storeModel.updateStore(id, data);
  }

  static async deleteStore(id: number): Promise<Store> {
    return storeModel.deleteStore(id);
  }

  static async softDeleteStore(id: number): Promise<Store> {
    return storeModel.softDeleteStore(id);
  }
}

export const storeService = new StoreService(); 