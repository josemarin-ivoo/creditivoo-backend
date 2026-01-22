import { Branch, User, Prisma } from "@prisma/client";
import { PaginationRequest } from "@requests/pagination-request";
import {
  PaginationResponse,
  PaginationResponseMapper,
} from "@response/PaginationMapper";
import { BranchRepository } from "./branch.repository";

export class BranchService {
  static async getAllBranches(
    user: Prisma.UserGetPayload<{ include: { branchs: true } }>,
    page: number,
    pageSize: number,
    tenantId?: number
  ): Promise<PaginationResponse<Branch>> {
    const pagination = new PaginationRequest(page, pageSize);
    const total = await BranchRepository.countBranches(tenantId);
    const data = await BranchRepository.getAllBranches(
      pagination.skip,
      pagination.take,
      tenantId
    );
    return PaginationResponseMapper.map(
      data,
      pagination.page,
      pagination.pageSize,
      total
    );
  }

  // static async getBranchesByUser(tenantId: number, branchIds: number[]): Promise<Branch[]> {
  //   return await branchModel.getBranchesByUser(tenantId, branchIds);
  // }

  static async createBranch(data: {
    name: string;
    description?: string;
    tenantId: number;
  }): Promise<Branch> {
    try {
      return await BranchRepository.createBranch(data);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  static async updateBranch(
    id: number,
    data: { name?: string; description?: string }
  ): Promise<Branch> {
    try {
      return await BranchRepository.updateBranch(id, data);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  static async deleteBranch(id: number): Promise<Branch> {
    try {
      return await BranchRepository.deleteBranch(id);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  static async softDeleteBranch(id: number): Promise<Branch> {
    try {
      return await BranchRepository.softDeleteBranch(id);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  static async getBranchById(id: number): Promise<Branch | null> {
    try {
      return await BranchRepository.getBranchById(id);
    } catch (error) {
      console.error(error);
      return null;
    }
  }

  static async getBranchesByTenantId(tenantId: number): Promise<Branch[]> {
    try {
      return await BranchRepository.getBranchesByTenantId(tenantId);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }
}
