import { PlanGroup } from "@prisma/client";
import { PaginationRequest } from "@requests/pagination-request";
import {
  PaginationResponse,
  PaginationResponseMapper,
} from "@response/PaginationMapper";
import { PlanGroupRepository } from "./planGroup.repository";

export class PlanGroupService {
  static async getAll(
    page: number,
    pageSize: number
  ): Promise<PaginationResponse<PlanGroup>> {
    const pagination = new PaginationRequest(page, pageSize);
    const total = await PlanGroupRepository.count();
    const data = await PlanGroupRepository.getAll(
      pagination.skip,
      pagination.take
    );

    return PaginationResponseMapper.map(
      data,
      pagination.page,
      pagination.pageSize,
      total
    );
  }

  static async getById(id: number): Promise<PlanGroup | null> {
    return await PlanGroupRepository.getById(id);
  }

  static async create(data: any): Promise<PlanGroup> {
    try {
      return await PlanGroupRepository.create(data);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  static async update(
    id: number,
    data: any
  ): Promise<PlanGroup | null> {
    try {
      return await PlanGroupRepository.update(id, data);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  static async delete(id: number): Promise<PlanGroup> {
    try {
      const item = await PlanGroupRepository.getById(id);
      if (!item) {
        throw new Error("PlanGroup not found");
      }
      return await PlanGroupRepository.delete(id);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  static async softDelete(id: number): Promise<PlanGroup | null> {
    try {
      return await PlanGroupRepository.softDelete(id);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  static async getFinancingTypesByGroupId(id: number): Promise<any[]> {
    try {
      const item = await PlanGroupRepository.getById(id);
      if (!item) {
        throw new Error("PlanGroup not found");
      }
      return await PlanGroupRepository.getFinancingTypesByGroupId(id);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }
}
