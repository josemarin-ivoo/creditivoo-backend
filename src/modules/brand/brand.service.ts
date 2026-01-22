import { Brand, Prisma } from "@prisma/client";
 import { PaginationRequest } from "@requests/pagination-request";
import { PaginationResponse, PaginationResponseMapper } from "@response/PaginationMapper";
import { CreateBrandData, UpdateBrandData } from "./brand.types";
import { BrandRepository } from "./brand.repository";
 
export class BrandService {
  static async getAllBrands(
    page: number = 1,
    pageSize: number = 50
  ): Promise<PaginationResponse<Brand>> {
    
    const pagination = new PaginationRequest(page, pageSize);

    const total = await BrandRepository.countBrands();
    const data = await BrandRepository.getAllBrands(
      pagination.skip,
      pagination.take
    );

    return PaginationResponseMapper.map(
      data,
      pagination.page,
      pagination.pageSize,
      total
    );
  }

  static async getBrandById(id: number): Promise<Brand | null> {
    return BrandRepository.getBrandById(id);
  }

  static async createBrand(data: CreateBrandData): Promise<Brand> {
    return BrandRepository.createBrand(data);
  }

  static async updateBrand(id: number, data: UpdateBrandData): Promise<Brand | null> {
    return BrandRepository.updateBrand(id, data);
  }

  static async deleteBrand(id: number): Promise<Brand | null> {
    try {
      return await BrandRepository.deleteBrand(id);
    } catch (error: any) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2003"
      ) {
        throw new Error(
          "No se puede eliminar esta marca porque esta asociada a uno o más dispositivos."
        );
      } else {
        throw new Error(`Error al eliminar marca: ${error.message}`);
      }
    }
  }

  static async softDeleteBrand(id: number): Promise<Brand | null> {
    return await BrandRepository.softDeleteBrand(id);
  }
}