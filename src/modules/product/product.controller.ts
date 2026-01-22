import { Request, Response } from "express";
import { ProductService } from "./product.service";

export class ProductController {
  public static async getAllProducts(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
 
      const { page, pageSize } = req.query;

      const paginationResponse = await ProductService.getAllProducts(
         Number(page) || 1,
        Number(pageSize) || 50,
       );

      res.json(paginationResponse);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  public static async importProducts(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const requestWithTenant = req as any;
      const tenantId = requestWithTenant.tenantId;

      const userId = requestWithTenant?.user?.id;
      if (!req.file) {
        res.status(400).json({ message: "No file uploaded" });
        return;
      }
      console.log("userId", userId);
      const products = await ProductService.importProducts(
        tenantId,
        req.file,
        userId
      );
      res.json(products);
    } catch (error: any) {
      if (
        error.message?.includes("no es un Excel válido") ||
        error.message?.includes("no contiene una tabla") ||
        error.message?.includes("no son válidas")
      ) {
        res.status(400).json({ message: error.message });
      } else {
        res.status(500).json({ message: error.message });
      }
    }
  }

  public static async getProductById(
    req: Request,
    res: Response
  ): Promise<void> {
    const product = await ProductService.getProductById(Number(req.params.id));
    if (product) {
      res.json(product);
    } else {
      res.status(404).json({ message: "Product not found" });
    }
  }

  public static async createProduct(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const requestWithTenant = req as any;
      const tenantId = requestWithTenant.tenantId;
      req.body.tenantId = tenantId;
      const product = await ProductService.createProduct(req.body);
      res.status(201).json(product);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  public static async updateProduct(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const product = await ProductService.updateProduct(
        Number(req.params.id),
        req.body
      );
      if (product) {
        res.json(product);
      } else {
        res.status(404).json({ message: "Product not found" });
      }
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  public static async deleteProduct(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const product = await ProductService.deleteProduct(
        Number(req.params.id)
      );
      if (product) {
        res.status(200).json({ message: "Product deleted successfully", product });
      } else {
        res.status(404).json({ message: "Product not found" });
      }
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  public static async softDeleteProduct(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const product = await ProductService.softDeleteProduct(
        Number(req.params.id)
      );
      res.json(product);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }
}