import { FinancingCategory } from "@prisma/client";
import { PaginationRequest } from "@requests/pagination-request";
import {
  PaginationResponse,
  PaginationResponseMapper,
} from "@response/PaginationMapper";
import { FinancingCategoryRepository } from "./financingCategory.repository";

export class FinancingCategoryService {
  static async getAll(
    tenantId: number,
    page: number,
    pageSize: number,
    branchId?: number
  ): Promise<PaginationResponse<FinancingCategory>> {
    const pagination = new PaginationRequest(page, pageSize);
    const total = await FinancingCategoryRepository.count(tenantId, branchId);
    const data = await FinancingCategoryRepository.getAll(
      pagination.skip,
      pagination.take,
      tenantId,
      branchId
    );

    return PaginationResponseMapper.map(
      data,
      pagination.page,
      pagination.pageSize,
      total
    );
  }

  static async getById(id: number): Promise<FinancingCategory | null> {
    return await FinancingCategoryRepository.getById(id);
  }

  static async create(data: any): Promise<FinancingCategory> {
    try {
      return await FinancingCategoryRepository.create(data);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  static async update(
    id: number,
    data: Partial<FinancingCategory>
  ): Promise<FinancingCategory | null> {
    try {
      return await FinancingCategoryRepository.update(id, data);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  static async delete(id: number): Promise<FinancingCategory> {
    try {
      const item = await FinancingCategoryRepository.getById(id);
      if (!item) {
        throw new Error("FinancingCategory not found");
      }
      return await FinancingCategoryRepository.delete(id);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  static async softDelete(id: number): Promise<FinancingCategory | null> {
    try {
      return await FinancingCategoryRepository.softDelete(id);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }
}

