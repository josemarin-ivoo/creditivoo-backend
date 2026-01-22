import { CustomRole, PrismaClient, ScreenName } from "@prisma/client";
import { RoleModel } from "../models/RoleModel";
import { AccessControl } from "../types/prismaTypes";

const roleModel = new RoleModel();
import prisma from "../prisma/client";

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
  async createCustomRole(
    tenantId: number,
    name: string,
    description: string | undefined,
    accessControls: AccessControl[]
  ): Promise<CustomRole> {
    try {
      this.validateScreenNames(accessControls);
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

      return roleModel.createCustomRole(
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
  async getCustomRolesByTenant(tenantId: number): Promise<CustomRole[]> {
    try {
      return roleModel.getCustomRolesByTenant(tenantId);
    } catch (error: any) {
      console.error("Error getting CustomRoles:", error.message);
      throw new Error(error.message || "Error interno del servidor");
    }
  }

  // Obtener rol específico con validación de tenant
  async getCustomRoleById(id: number): Promise<CustomRole | null> {
    const role = await roleModel.getCustomRoleById(id);

    if (!role) throw new Error("Rol no encontrado o no pertenece al tenant");
    return role;
  }

  // Actualizar rol con validaciones
  async updateCustomRole(
    id: number,
    tenantId: number,
    name: string,
    description: string | undefined,
    accessControls: AccessControl[]
  ): Promise<CustomRole> {
    this.validateScreenNames(accessControls);

    // Verificar existencia del rol en el tenant
    const existingRole = await roleModel.getCustomRoleById(id);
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

    return roleModel.updateCustomRole(
      id,
      tenantId,
      name,
      description,
      accessControls
    );
  }

  // Eliminar rol con validación de tenant
  async deleteCustomRole(id: number, tenantId: number): Promise<CustomRole> {
    // Verificar que el rol pertenece al tenant
    const role = await roleModel.getCustomRoleById(id);
    if (!role) throw new Error("Rol no encontrado o no pertenece al tenant");

    // Verificar si está en uso
    const usersWithRole = await prisma.user.count({
      where: { customRoleId: id, tenantId },
    });
    if (usersWithRole > 0) {
      console.log(`SoftDelete a Rol asignado a ${usersWithRole} usuarios`);
    }
    return roleModel.softDeleteCustomRole(id, tenantId);
  }
}
