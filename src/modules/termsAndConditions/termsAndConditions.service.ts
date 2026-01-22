import { TermsAndConditions } from "@prisma/client";
import { termsAndConditionsModel } from "@models/TermsAndConditionsModel";
import { PaginationRequest } from "@requests/pagination-request";
import { PaginationResponse, PaginationResponseMapper } from "@response/PaginationMapper";

export class TermsAndConditionsService {
  static async getAllTermsAndConditions(page: number, pageSize: number ): Promise<PaginationResponse<TermsAndConditions>> {
    const pagination = new PaginationRequest(page, pageSize);

    const total = await termsAndConditionsModel.countTermsAndConditions();
    const data = await termsAndConditionsModel.getAllTermsAndConditions(pagination.skip, pagination.take);

    return PaginationResponseMapper.map(data, pagination.page, pagination.pageSize, total);
  }

  static async getTermsAndConditionsById(id: number): Promise<TermsAndConditions | null> {
    return termsAndConditionsModel.getTermsAndConditionsById(id);
  }

  static async getActiveTermsAndConditions(): Promise<TermsAndConditions | null> {
    return termsAndConditionsModel.getActiveTermsAndConditions();
  }

  static async createTermsAndConditions(data: Omit<TermsAndConditions, "id">): Promise<TermsAndConditions> {
    return termsAndConditionsModel.createTermsAndConditions(data);
  }

  static async updateTermsAndConditions(id: number, data: Partial<TermsAndConditions>): Promise<TermsAndConditions> {
    return termsAndConditionsModel.updateTermsAndConditions(id, data);
  }

  static async deleteTermsAndConditions(id: number): Promise<TermsAndConditions> {
    return termsAndConditionsModel.deleteTermsAndConditions(id);
  }

  static async softDeleteTermsAndConditions(id: number): Promise<TermsAndConditions> {
    return termsAndConditionsModel.softDeleteTermsAndConditions(id);
  }
}

export const termsAndConditionsService = new TermsAndConditionsService(); 