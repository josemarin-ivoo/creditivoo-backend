import { FileUpload } from "@prisma/client";
import prisma from "../../prisma/client";

export class FileUploadRepository {
 
  static async create(data: {
    filename: string;
    originalName: string;
    path: string;
    url: string;
    mimetype: string;
    size: number;
    metadata?: any;
    entityType: string;
    entityId?: number;
    tenantId?: number;
  }): Promise<FileUpload> {
    return prisma.fileUpload.create({
      data,
    });
  }

  static async findById(id: number): Promise<FileUpload | null> {
    return prisma.fileUpload.findUnique({
      where: { id },
    });
  }

  static async findByEntity(
    entityType: string,
    entityId: number
  ): Promise<FileUpload[]> {
    return prisma.fileUpload.findMany({
      where: {
        entityType,
        entityId,
      },
    });
  }

  static async findByTenant(tenantId: number): Promise<FileUpload[]> {
    return prisma.fileUpload.findMany({
      where: {
        tenantId,
      },
    });
  }

  static async delete(id: number): Promise<FileUpload> {
    return prisma.fileUpload.delete({
      where: { id },
    });
  }

  static async update(id: number, data: any): Promise<FileUpload> {
    return prisma.fileUpload.update({
      where: { id },
      data,
    });
  }
}
