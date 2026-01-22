import { Request, Response } from "express";
import { BrandService } from "./brand.service";
import {  CreateBrandData, UpdateBrandData } from "./brand.types";

export class BrandController {
 
  public static async getAllBrands(req: Request, res: Response): Promise<void> {
    try {

      const { page, pageSize } = req.query;
  
      const response = await BrandService.getAllBrands(
        Number(page) || 1,
        Number(pageSize) || 50,
      ); 

      res.json(response);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
  
  public static async getBrandById(req: Request, res: Response): Promise<void> {
    const brand = await BrandService.getBrandById(Number(req.params.id));
    if (brand) {
      res.json(brand);
    } else {
      res.status(404).json({ message: "Brand not found" });
    }
  }

  public static async createBrand(req: Request, res: Response): Promise<void> {
    try {
      const brandData: CreateBrandData = req.body;
      const brand = await BrandService.createBrand(brandData);
      res.status(201).json(brand);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
  
  public static async updateBrand(req: Request, res: Response): Promise<void> {
    try {
      const updateData: UpdateBrandData = req.body;
      const brand = await BrandService.updateBrand(
        Number(req.params.id),
        updateData
      );
      if (brand) {
        res.json(brand);
      } else {
        res.status(404).json({ message: "Brand not found" });
      }
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async deleteBrand(req: Request, res: Response): Promise<void> {
    try {
      const brand = await BrandService.deleteBrand(Number(req.params.id));
      res.json({ message: "Marca eliminada exitosamente", brand });
    } catch (error: any) {
      if (error.message.includes("No se puede eliminar")) {
        res.status(400).json({ message: error.message });
      } else {
        res.status(500).json({
          message: "Error interno del servidor al intentar eliminar esta marca",
        });
      }
    }
  }

  public static async softDeleteBrand(req: Request, res: Response): Promise<void> {
    const brand = await BrandService.softDeleteBrand(Number(req.params.id));
    res.json(brand);
  }
}