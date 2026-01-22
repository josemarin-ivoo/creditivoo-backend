import { SubCategoryModel } from "@models/SubCategoryModel";
import { PaginationRequest } from "@requests/pagination-request";
import {
  PaginationResponse,
  PaginationResponseMapper,
} from "@response/PaginationMapper";

const subCategoryModel = new SubCategoryModel();

export class SubCategoryService {
  static async createSubCategory(data: {
    name: string;
    description?: string;
    categoryId?: number;
  }) {
    try {
      if (!data.name) {
        throw new Error("SubCategory name is required");
      }

  

      const subCategoryData = {
        name: data.name,
        description: data.description,
        categoryId: data.categoryId,
      }

      const subCategory = await subCategoryModel.create(subCategoryData);
      return subCategory;
    } catch (error: any) {
      console.error("Error creating subcategory:", error);
      throw new Error(error.message || "Error creating subcategory");
    }
  }

  static async getAllSubCategories(
    {
      page,
      pageSize,
      categoryId,
      brandId,
      isDevice = false,
      branchId,
    }: any,
    tenantId?: number | null
  ): Promise<PaginationResponse<any>> {
    try {
      // Si se solicita desde un dispositivo, devolvemos todos los registros omitiendo paginación
      const whereFilters: any = {};

      if (categoryId) {
        // Filtrar por categoría (one-to-many relationship)
        whereFilters.categoryId = categoryId;
      }

      if (brandId) {
        // Filtrar por relación con marcas
        whereFilters.brands = {
          some: {
            id: brandId,
          },
        };
      }

      if (branchId) {
        // filtrar por branch
        whereFilters.branchId = branchId;
      }

      if (isDevice) {
        const total = await subCategoryModel.countSubCategories(
          whereFilters,
          tenantId
        );

        const data = await subCategoryModel.findAll(
          undefined,
          undefined,
          whereFilters,
          tenantId
        );

        return PaginationResponseMapper.map(data, 1, total, total);
      }

      const pagination = new PaginationRequest(page, pageSize);

      const total = await subCategoryModel.countSubCategories(
        whereFilters,
        tenantId
      );

      const data = await subCategoryModel.findAll(
        pagination.skip,
        pagination.take,
        whereFilters,
        tenantId
      );

      return PaginationResponseMapper.map(
        data,
        pagination.page,
        pagination.pageSize,
        total
      );
    } catch (error: any) {
      console.error("Error fetching subcategories:", error);
      throw new Error(error.message || "Error fetching subcategories");
    }
  }

  static async getSubCategoryById(id: number) {
    try {
      const subCategory = await subCategoryModel.findById(id);
      if (!subCategory) {
        throw new Error("SubCategory not found");
      }
      return subCategory;
    } catch (error: any) {
      console.error("Error fetching subcategory:", error);
      throw new Error(error.message || "Error fetching subcategory");
    }
  }

  static async updateSubCategory(
    id: number,
    data: {
      name?: string;
      description?: string;
      htmlText?: string;
      categoryId?: number;
      brandIds?: number[];
    }
  ) {
    try {
      const subCategory = await subCategoryModel.findById(id);
      if (!subCategory) {
        throw new Error("SubCategory not found");
      }

      return await subCategoryModel.update(id, data);
    } catch (error: any) {
      console.error("Error updating subcategory:", error);
      throw new Error(error.message || "Error updating subcategory");
    }
  }

  static async deleteSubCategory(id: number) {
    try {
      const subCategory = await subCategoryModel.findById(id);
      if (!subCategory) {
        throw new Error("SubCategory not found");
      }

      return await subCategoryModel.delete(id);
    } catch (error: any) {
      console.error("Error deleting subcategory:", error);
      throw new Error(error.message || "Error deleting subcategory");
    }
  }

  static async softDeleteSubCategory(id: number) {
    return await subCategoryModel.softDeleteSubCategory(id);
  }
} 