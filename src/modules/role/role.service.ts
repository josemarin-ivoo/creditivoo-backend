import { CustomRole, ScreenName } from "@prisma/client";
import { AccessControl } from "@prisma/client";
import { RoleRepository } from "./role.repository";

import prisma from "../../prisma/client";

export class RoleService {
  // Validación de ScreenNames
  private validateScreenNames(data: AccessControl[]): void {
    try {
      const validScreenNames = Object.values(ScreenName);

      for (const access of data) {
        if (!validScreenNames.includes(access.screenName)) {
          throw new Error(`ScreenName inválido: ${access.screenName}`);
        }
      }
    } catch (error: any) {
      console.error("Error validating ScreenNames:", error.message);
      throw new Error(error.message || "Error interno del servidor");
    }
  }

  // Crear rol con validación de tenant y screenNames
  static async createCustomRole(
    tenantId: number,
    name: string,
    description: string | undefined,
    accessControls: AccessControl[]
  ): Promise<CustomRole> {
    try {
       // Verificar que el tenant existe
      const tenantExists = await prisma.tenant.findUnique({
        where: { id: tenantId },
      });
      if (!tenantExists) throw new Error("Tenant no existe");

      // Verificar nombre único por tenant
      const existingRole = await prisma.customRole.findFirst({
        where: { name, tenantId },
      });
      if (existingRole)
        throw new Error("Nombre de rol ya existe en este tenant");

      return RoleRepository.createCustomRole(
        tenantId,
        name,
        description,
        accessControls
      );
    } catch (error: any) {
      console.error("Error creating CustomRole:", error.message);
      throw new Error(error.message || "Error interno del servidor");
    }
  }

  // Obtener todos los roles de un tenant
  static async getCustomRolesByTenant(tenantId: number): Promise<CustomRole[]> {
    try {
      return RoleRepository.getCustomRolesByTenant(tenantId);
    } catch (error: any) {
      console.error("Error getting CustomRoles:", error.message);
      throw new Error(error.message || "Error interno del servidor");
    }
  }

  // Obtener rol específico con validación de tenant
  static async getCustomRoleById(id: number): Promise<CustomRole | null> {
    const role = await RoleRepository.getCustomRoleById(id);

    if (!role) throw new Error("Rol no encontrado o no pertenece al tenant");
    return role;
  }

  // Actualizar rol con validaciones
  static async updateCustomRole(
    id: number,
    tenantId: number,
    name: string,
    description: string | undefined,
    accessControls: AccessControl[]
  ): Promise<CustomRole> {
 
    // Verificar existencia del rol en el tenant
    const existingRole = await RoleRepository.getCustomRoleById(id);
    if (!existingRole) throw new Error("Rol no existe");

    // Validar unicidad del nombre (excluyendo el propio)
    const nameConflict = await prisma.customRole.findFirst({
      where: {
        name,
        tenantId,
        NOT: { id },
      },
    });
    if (nameConflict) throw new Error("Nombre de rol ya está en uso");

    return RoleRepository.updateCustomRole(
      id,
      tenantId,
      name,
      description,
      accessControls
    );
  }

  static async deleteCustomRole(id: number, tenantId: number): Promise<CustomRole> {
     const role = await RoleRepository.getCustomRoleById(id);
    if (!role) throw new Error("Rol no encontrado o no pertenece al tenant");

    const usersWithRole = await prisma.user.count({
      where: { customRoleId: id, tenantId },
    });
 
    return RoleRepository.softDeleteCustomRole(id, tenantId);
  }
}
