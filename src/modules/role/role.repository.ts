import { Role, RoleName, CustomRole, AccessControl } from "@prisma/client";
import prisma from "../../prisma/client";

export class RoleRepository {
  static async getRoleByName(name: RoleName): Promise<Role | null> {
    return prisma.role.findUnique({ where: { name } });
  }
  static async getRoleById(id: number): Promise<Role | null> {
    return prisma.role.findUnique({ where: { id } });
  }

  // Método para crear CustomRole con permisos
  static async createCustomRole(
    tenantId: number,
    name: string,
    description?: string,
    accessControls?: AccessControl[]
  ): Promise<CustomRole> {
    return prisma.customRole.create({
      data: {
        name,
        description,
        tenant: { connect: { id: tenantId } },
        accessControls: {
          create: accessControls?.map((ac: any) => ({
            screenName: ac.screenName,
            actions: ac.actions || [],
          })),
        },
      },
      include: {
        accessControls: true,
      },
    });
  }

  // Obtener todos los CustomRoles de un Tenant
  static async getCustomRolesByTenant(tenantId: number): Promise<CustomRole[]> {
    return prisma.customRole.findMany({
      where: { tenantId, isDeleted: false },
      include: {
        accessControls: true,
      },
    });
  }

  // Obtener un CustomRole por ID
  static async getCustomRoleById(id: number): Promise<CustomRole | null> {
    return prisma.customRole.findUnique({
      where: { id, isDeleted: false },
      include: {
        accessControls: true,
      },
    });
  }

  // Actualizar CustomRole y sus permisos
  static async updateCustomRole(
    id: number,
    tenantId: number,
    name: string,
    description?: string,
    accessControls?: AccessControl[]
  ): Promise<CustomRole> {
    return prisma.customRole.update({
      where: { id, tenantId },
      data: {
        name,
        description,
        accessControls: {
          deleteMany: {}, // Eliminar permisos existentes
          create: accessControls?.map((ac: any) => ({
            screenName: ac.screenName,
            actions: ac.actions || [],
          })),
        },
      },
      include: {
        accessControls: true,
      },
    });
  }

  // Eliminar CustomRole (con validación de Tenant)
  static async deleteCustomRole(
    id: number,
    tenantId: number
  ): Promise<CustomRole> {
    return prisma.customRole.delete({
      where: { id, tenantId },
      include: {
        accessControls: true,
      },
    });
  }

  static async softDeleteCustomRole(
    id: number,
    tenantId: number
  ): Promise<CustomRole> {
    return prisma.customRole.update({
      where: { id, tenantId },
      data: { isDeleted: true },
    });
  }
}
