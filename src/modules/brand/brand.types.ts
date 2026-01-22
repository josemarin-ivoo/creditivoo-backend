import { Brand } from "@prisma/client";

// Request types
export type CreateBrandData = {
  name: string;
  description: string;
  isActive?: boolean;
  tenantId?: number;
  branchId?: number;
  categoryIds?: number[];
};

export type UpdateBrandData = {
  name?: string;
  description?: string;
  isActive?: boolean;
  tenantId?: number;
  branchId?: number;
  categoryIds?: number[];
};

// Query parameters types
export type GetAllBrandsQuery = {
  page?: string;
  pageSize?: string;
  is_device?: string;
  tenantId?: string;
};

export type BrandFilters = {
  tenantId?: number;
  branchId?: number;
  isDevice?: boolean;
};

// Response types
export type BrandWithRelations = Brand & {
  tenant?: any;
  category?: any[];
  devices?: any[];
  products?: any[];
};

export type BrandResponse = {
  id: number;
  name: string;
  description: string;
  isActive: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
  tenantId: number | null;
  branchId: number | null;
  tenant?: any;
  category?: any[];
  devices?: any[];
  products?: any[];
};

// Service operation results
export type BrandOperationResult = {
  success: boolean;
  data?: Brand;
  message?: string;
  error?: string;
};

export type DeleteBrandResult = {
  success: boolean;
  message: string;
  brand?: Brand;
};

// Repository method types
export type BrandRepositoryMethods = {
  getAllBrands: (
    page: number,
    pageSize: number,
    tenantId: any,
    isDevice: boolean,
    branchId?: number
  ) => Promise<any>;
  getBrandById: (id: number) => Promise<Brand | null>;
  createBrand: (data: CreateBrandData) => Promise<Brand>;
  updateBrand: (id: number, data: UpdateBrandData) => Promise<Brand | null>;
  deleteBrand: (id: number) => Promise<Brand | null>;
  softDeleteBrand: (id: number) => Promise<Brand | null>;
};