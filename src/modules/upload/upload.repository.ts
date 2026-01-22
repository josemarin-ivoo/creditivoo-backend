import { Upload } from "@prisma/client";
import prisma from "../../prisma/client";

export class UploadRepository {
  static async createUpload(data: any): Promise<Upload> {
    return prisma.upload.create({
      data,
    });
  }
}
