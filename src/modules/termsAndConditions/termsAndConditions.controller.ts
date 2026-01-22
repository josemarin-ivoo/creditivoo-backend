import { Request, Response } from 'express';
import { TermsAndConditionsService } from './termsAndConditions.service';
export class TermsAndConditionsController {
  public static async getAllTermsAndConditions(req: Request, res: Response): Promise<void> {
    try {
 
    
      const { page, pageSize} = req.query;
      const response = await TermsAndConditionsService.getAllTermsAndConditions(
        Number(page) || 1,
        Number(pageSize) || 50,
         
      ); 

      res.json(response);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
  
  public static async getTermsAndConditionsById(req: Request, res: Response): Promise<void> {
    const terms = await TermsAndConditionsService.getTermsAndConditionsById(Number(req.params.id));
    if (terms) {
      res.json(terms);
    } else {
      res.status(404).json({ message: "Terms and Conditions not found" });
    }
  }

  public static async getActiveTermsAndConditions(req: Request, res: Response): Promise<void> {
    try {
      const terms = await TermsAndConditionsService.getActiveTermsAndConditions();
      if (terms) {
        res.json(terms);
      } else {
        res.status(404).json({ message: "Active Terms and Conditions not found" });
      }
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async createTermsAndConditions(req: Request, res: Response): Promise<void> {
    try {
      const terms = await TermsAndConditionsService.createTermsAndConditions(req.body);
      res.status(201).json(terms);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async updateTermsAndConditions(req: Request, res: Response): Promise<void> {
    const terms = await TermsAndConditionsService.updateTermsAndConditions(Number(req.params.id), req.body);
    res.json(terms);
  }

  public static async deleteTermsAndConditions(req: Request, res: Response): Promise<void> {
    await TermsAndConditionsService.deleteTermsAndConditions(Number(req.params.id));
    res.status(204).send();
  }

  public static async softDeleteTermsAndConditions(req: Request, res: Response): Promise<void> {
    await TermsAndConditionsService.softDeleteTermsAndConditions(Number(req.params.id));
    res.status(204).send();
  }
} 