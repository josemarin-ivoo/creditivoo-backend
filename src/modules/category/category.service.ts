import { PaginationRequest } from "@requests/pagination-request";
import {
  PaginationResponse,
  PaginationResponseMapper,
} from "@response/PaginationMapper";
import { CategoryRepository } from "./category.repository";

export class CategoryService {
  static async createCategory(data: {
    name: string;
    description?: string;
    tenantId?: number;
    branchId?: number;
  }) {
    try {
      if (!data.name) {
        throw new Error("Category name is required");
      }

      const category = await CategoryRepository.create(data);
      console.log(category);
      return category;
    } catch (error: any) {
      console.error("Error creating category:", error);
      throw new Error(error.message || "Error creating category");
    }
  }

  static async getAllCategories(
    tenantId?: number,
    page: number = 1,
    pageSize: number = 10,
    isDevice: boolean = false,
    branchId?: number
  ): Promise<PaginationResponse<any>> {
    try {
      // Si se solicita desde un dispositivo, omitimos la paginación devolviendo todos los registros
      if (isDevice) {
        const total = await CategoryRepository.countCategories(tenantId, branchId);
        const data = await CategoryRepository.findAll(tenantId, undefined, undefined, branchId);

        // Devolvemos la misma estructura de respuesta pero con pageSize = total
        return PaginationResponseMapper.map(data, 1, total, total);
      }

      const pagination = new PaginationRequest(page, pageSize);
      const total = await CategoryRepository.countCategories(tenantId, branchId);
      const data = await CategoryRepository.findAll(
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
    } catch (error: any) {
      console.error("Error fetching categories:", error);
      throw new Error(error.message || "Error fetching categories");
    }
  }

  static async getCategoryById(id: number) {
    try {
      const category = await CategoryRepository.findById(id);
      if (!category) {
        throw new Error("Category not found");
      }
      return category;
    } catch (error: any) {
      console.error("Error fetching category:", error);
      throw new Error(error.message || "Error fetching category");
    }
  }

  static async updateCategory(
    id: number,
    data: { name?: string; description?: string }
  ) {
    try {
      const category = await CategoryRepository.findById(id);
      if (!category) {
        throw new Error("Category not found");
      }

      return await CategoryRepository.update(id, data);
    } catch (error: any) {
      console.error("Error updating category:", error);
      throw new Error(error.message || "Error updating category");
    }
  }

  static async deleteCategory(id: number) {
    try {
      const category = await CategoryRepository.findById(id);
      if (!category) {
        throw new Error("Category not found");
      }

      return await CategoryRepository.delete(id);
    } catch (error: any) {
      console.error("Error deleting category:", error);
      throw new Error(error.message || "Error deleting category");
    }
  }

  static async softDeleteCategory(id: number) {
    return await CategoryRepository.softDeleteCategory(id);
  }
}
