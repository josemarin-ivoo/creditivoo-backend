import { Request, Response } from "express";
import { RoleService } from "../services/RoleService";
import { AccessControl } from "../types/prismaTypes";

const roleService = new RoleService();

export class RoleController {
  // Crear nuevo CustomRole
  public static async createCustomRole(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { tenantId, name, description, accessControls } = req.body;

      if (!tenantId || !name || !Array.isArray(accessControls)) {
        res.status(400).json({
          message: "tenantId, name y accessControls son requeridos",
        });
        return;
      }

      const newRole = await roleService.createCustomRole(
        Number(tenantId),
        name,
        description,
        accessControls
      );

      res.status(201).json(newRole);
    } catch (error: any) {
      console.error("Error creating CustomRole:", error.message);
      const status = error.message.includes("no existe") ? 404 : 500;
      res
        .status(status)
        .json({ message: error.message || "Error interno del servidor" });
    }
  }

  // Obtener todos los CustomRoles del Tenant
  public static async getCustomRoles(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { tenantId } = req.params;

      if (!tenantId) {
        res.status(400).json({ message: "tenantId es requerido" });
        return;
      }

      const roles = await roleService.getCustomRolesByTenant(Number(tenantId));
      res.status(200).json(roles);
    } catch (error: any) {
      console.error("Error getting CustomRoles:", error.message);
      res.status(500).json({ message: "Error interno del servidor" });
    }
  }

  // Obtener un CustomRole por ID
  public static async getCustomRoleById(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { id } = req.params;

      const role = await roleService.getCustomRoleById(Number(id));

      if (!role) {
        res.status(404).json({ message: "Rol no encontrado" });
        return;
      }

      res.status(200).json(role);
    } catch (error: any) {
      console.error("Error getting CustomRole:", error.message);
      res.status(500).json({ message: "Error interno del servidor" });
    }
  }

  // Actualizar CustomRole
  public static async updateCustomRole(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { tenantId, name, description, accessControls } = req.body;
      const { id } = req.params;

      if (!tenantId || !name || !Array.isArray(accessControls)) {
        res.status(400).json({
          message: "tenantId, name y accessControls son requeridos",
        });
        return;
      }

      const updatedRole = await roleService.updateCustomRole(
        Number(id),
        Number(tenantId),
        name,
        description,
        accessControls
      );

      res.status(200).json(updatedRole);
    } catch (error: any) {
      console.error("Error updating CustomRole:", error.message);
      const status = error.message.includes("no existe") ? 404 : 500;
      res
        .status(status)
        .json({ message: error.message || "Error interno del servidor" });
    }
  }

  // Eliminar CustomRole
  public static async deleteCustomRole(
    req: any,
    res: Response
  ): Promise<void> {
    try {
      const tenantId = req.tenantId;
      const { id } = req.query;

      if (!tenantId) {
        res.status(400).json({ message: "tenantId es requerido" });
        return;
      }

      const deletedRole = await roleService.deleteCustomRole(
        Number(id),
        Number(tenantId)
      );

      res.status(200).json({
        message: "Rol eliminado exitosamente",
        deletedRole,
      });
    } catch (error: any) {
      console.error("Error deleting CustomRole:", error.message);
      const status = error.message.includes("no encontrado")
        ? 404
        : error.message.includes("asignado")
          ? 409
          : 500;
      res
        .status(status)
        .json({ message: error.message || "Error interno del servidor" });
    }
  }
}
