
import { TenantConfig } from "@prisma/client";
import { TenantConfigModel } from "@models/TenantConfigModel";

const tenantConfigModel = new TenantConfigModel();

export class TenantConfigService {
  static async getTenantConfigByTenantId(tenantId: number): Promise<TenantConfig | null> {
    return tenantConfigModel.findByTenantId(tenantId);
  }

  static async createTenantConfig(data: any): Promise<TenantConfig> {
    return tenantConfigModel.create(data);
  }

  static async updateTenantConfig(
    tenantId: number,
    data: any
  ): Promise<TenantConfig | null> {
    return tenantConfigModel.update(tenantId, data);
  }

  static async deleteTenantConfig(tenantId: number): Promise<void> {
    await tenantConfigModel.delete(tenantId);
  }
}
