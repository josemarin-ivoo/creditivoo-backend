import { PrismaClient, FileUpload } from "@prisma/client";

export class FileUploadModel {
  private prisma: PrismaClient;

  constructor() {
    this.prisma = new PrismaClient();
  }

  async create(data: {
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
    return this.prisma.fileUpload.create({
      data,
    });
  }

  async findById(id: number): Promise<FileUpload | null> {
    return this.prisma.fileUpload.findUnique({
      where: { id },
    });
  }

  async findByEntity(
    entityType: string,
    entityId: number
  ): Promise<FileUpload[]> {
    return this.prisma.fileUpload.findMany({
      where: {
        entityType,
        entityId,
      },
    });
  }

  async findByTenant(tenantId: number): Promise<FileUpload[]> {
    return this.prisma.fileUpload.findMany({
      where: {
        tenantId,
      },
    });
  }

  async delete(id: number): Promise<FileUpload> {
    return this.prisma.fileUpload.delete({
      where: { id },
    });
  }

  async update(id: number, data: any): Promise<FileUpload> {
    return this.prisma.fileUpload.update({
      where: { id },
      data,
    });
  }
}
