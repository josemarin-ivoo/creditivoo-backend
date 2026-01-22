import { Tenant } from "@prisma/client";

import {
  PaginationResponse,
  PaginationResponseMapper,
} from "@response/PaginationMapper";
import { PaginationRequest } from "@requests/pagination-request";

import { TenantRepository } from "./tenant.repository";

export class TenantService {
  static async getAllTenants(
    page: number,
    pageSize: number,
    tenantId: number
  ): Promise<PaginationResponse<Tenant>> {
    const pagination = new PaginationRequest(page, pageSize);
    const total = await TenantRepository.countTenants(tenantId);
    const data = await TenantRepository.getAllTenants(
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

  static async createTenant(data: any): Promise<any> {
    try {
      const { activeLicenses, ...tenantData } = data;
      const tenant = await TenantRepository.createTenant(tenantData);
      return tenant;
    } catch (error) {
      console.log(error);
      throw error;
    }
  }

  static async getTenantBySubdomain(subdomain: string): Promise<any | null> {
    return "";
  }

  static async getTenantById(id: number): Promise<Tenant | null> {
    try {
      return TenantRepository.getTenantById(id);
    } catch (error) {
      console.log(error);
      return null;
    }
  }

  static async updateTenant(id: number, data: any): Promise<Tenant> {
    try {
      const { activeLicenses, ...tenantData } = data;
      const tenant = await TenantRepository.updateTenant(id, tenantData);
      return tenant;
    } catch (error) {
      console.log(error);
      throw error;
    }
  }

  static async getTenantBySlug(slug: string): Promise<any | null> {
    return TenantRepository.getTenantBySlug(slug);
  }

  static async getTenantByUserId(userId: number): Promise<Tenant | null> {
    return TenantRepository.getTenantByUserId(userId);
  }

  static async deleteTenant(id: number): Promise<Tenant> {
    return TenantRepository.deleteTenant(id);
  }

  static async softDeleteTenant(id: number): Promise<Tenant | null> {
    return TenantRepository.softDeleteTenant(id);
  }

  static async checkSlugAvailability(
    slug: string,
    excludeId?: number
  ): Promise<{ available: boolean }> {
    const available = await TenantRepository.isSlugAvailable(slug, excludeId);
    return { available };
  }
}
