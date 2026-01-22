import { Request, Response } from "express";
import { ExchangeRateService } from "./exchangeRate.service";
import { Currency, RateSource, RoleName } from "@prisma/client"; // Importamos los enums

// Define a custom interface for the request with user property
interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    role?: {
      name: string;
    };
    [key: string]: any;
  };
  tenantId?: number;
  params: any;
  body: any;
  query: any;
}

export class ExchangeRateController {
  // Obtener todas las tasas de cambio
  static async getAllExchangeRates(req: AuthenticatedRequest, res: Response) {
    try {
      let tenantId = req.tenantId;

      // If tenantId is not available but user is, try to get tenantId from user
      if (!tenantId && req.user?.id) {
        const userTenantId = await ExchangeRateService.getTenantIdFromUserId(
          req.user.id
        );
        if (userTenantId) {
          tenantId = userTenantId;
        }
      }

      // For non-super_admin users, tenantId is required
      if (!tenantId && req.user?.role?.name !== RoleName.SUPER_ADMIN) {
        return res.status(400).json({ error: "Tenant ID is required" });
      }

      const exchangeRates =
        await ExchangeRateService.getAllExchangeRates(tenantId);
      res.json(exchangeRates);
    } catch (error) {
      res.status(500).json({ error: "Error al obtener las tasas de cambio" });
    }
  }

  // Actualizar una tasa de cambio por moneda y fuente
  static async updateExchangeRate(req: AuthenticatedRequest, res: Response) {
    const { currency, source } = req.params;
    const { rate } = req.body;
    const userId = req.user?.id;
    let tenantId = req.tenantId;

    // If tenantId is not available but user is, try to get tenantId from user
    if (!tenantId && userId) {
      const userTenantId =
        await ExchangeRateService.getTenantIdFromUserId(userId);
      if (userTenantId) {
        tenantId = userTenantId;
      }
    }

    // For non-super_admin users, tenantId is required
    if (!tenantId && req.user?.role?.name !== RoleName.SUPER_ADMIN) {
      return res.status(400).json({ error: "Tenant ID is required" });
    }

    try {
      const updatedRate = await ExchangeRateService.updateExchangeRate(
        currency as Currency,
        source as RateSource,
        rate,
        tenantId,
        userId
      );
      if (updatedRate) {
        console.log("Tasa actualizada:", updatedRate);
        res.status(200).json(updatedRate);
      }
    } catch (error) {
      res.status(500).json({ error: "Error al actualizar la tasa de cambio" });
    }
  }

  // Crear una nueva tasa de cambio
  static async createExchangeRate(req: AuthenticatedRequest, res: Response) {
    const { rate } = req.body;
    const userId = req.user?.id;
    let tenantId = req.tenantId;

    // If tenantId is not available but user is, try to get tenantId from user
    if (!tenantId && userId) {
      const userTenantId =
        await ExchangeRateService.getTenantIdFromUserId(userId);
      if (userTenantId) {
        tenantId = userTenantId;
      }
    }

    // For non-super_admin users, tenantId is required
    if (!tenantId && req.user?.role?.name !== RoleName.SUPER_ADMIN) {
      return res.status(400).json({ error: "Tenant ID is required" });
    }

    console.log(rate, tenantId, userId);

    try {
      const newExchangeRate = await ExchangeRateService.createExchangeRate(
        rate,
        tenantId,
        userId
      );
      res.status(201).json(newExchangeRate);
    } catch (error) {
      res.status(500).json({ error: "Error al crear la tasa de cambio" });
    }
  }

  static async getLatestBcvUsdRate(req: AuthenticatedRequest, res: Response) {
    try {
      const latestRate = await ExchangeRateService.getLatestBcvUsdRate();

      res.json(latestRate);
    } catch (error) {
      res
        .status(500)
        .json({ error: "Error al obtener la tasa de cambio BCV-USD" });
    }
  }

  // Get exchange rate history
  static async getExchangeRateHistory(
    req: AuthenticatedRequest,
    res: Response
  ) {
    try {
      const { currency, source } = req.query;
      let tenantId = req.tenantId;

      // If tenantId is not available but user is, try to get tenantId from user
      if (!tenantId && req.user?.id) {
        const userTenantId = await ExchangeRateService.getTenantIdFromUserId(
          req.user.id
        );
        if (userTenantId) {
          tenantId = userTenantId;
        }
      }

      // For non-super_admin users, tenantId is required
      if (!tenantId && req.user?.role?.name !== RoleName.SUPER_ADMIN) {
        return res.status(400).json({ error: "Tenant ID is required" });
      }

      const history =
        await ExchangeRateService.getExchangeRateHistory(tenantId);

      res.json(history);
    } catch (error) {
      res
        .status(500)
        .json({ error: "Error al obtener el historial de tasas de cambio" });
    }
  }

  // Get exchange rate by ID
  static async getExchangeRateById(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({ error: "Exchange rate ID is required" });
      }

      const exchangeRate = await ExchangeRateService.getExchangeRateById(
        Number(id)
      );

      if (!exchangeRate) {
        return res.status(404).json({ error: "Exchange rate not found" });
      }

      res.json(exchangeRate);
    } catch (error) {
      res.status(500).json({ error: "Error al obtener la tasa de cambio" });
    }
  }

  // Delete exchange rate
  static async deleteExchangeRate(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({ error: "Exchange rate ID is required" });
      }

      await ExchangeRateService.deleteExchangeRate(Number(id));

      res.status(200).json({ message: "Exchange rate deleted successfully" });
    } catch (error: any) {
      const status = error.message.includes("not found") ? 404 : 500;
      res.status(status).json({
        error: error.message || "Error al eliminar la tasa de cambio",
      });
    }
  }

  // Get latest VES (Bolívares) exchange rate
  static async getLatestVesRate(req: AuthenticatedRequest, res: Response) {
    try {
      let tenantId = req.tenantId;

      // If tenantId is not available but user is, try to get tenantId from user
      if (!tenantId && req.user?.id) {
        const userTenantId = await ExchangeRateService.getTenantIdFromUserId(
          req.user.id
        );
        if (userTenantId) {
          tenantId = userTenantId;
        }
      }

      const latestVesRate =
        await ExchangeRateService.getLatestVesRate(tenantId);

      if (!latestVesRate) {
        return res
          .status(404)
          .json({ error: "No se encontró tasa de cambio en Bs activa" });
      }

      res.json(latestVesRate);
    } catch (error) {
      res
        .status(500)
        .json({ error: "Error al obtener la última tasa de cambio en Bs" });
    }
  }
}
