import AWS from "aws-sdk";
import { v4 as uuidv4 } from "uuid";
import { FileUploadRepository } from "./fileUpload.repository";

// Initialize AWS S3
AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION,
});

const s3 = new AWS.S3();

export class FileUploadService {
  /**
   * Upload file to S3 and create database record
   */
  static async uploadFile(
    file: Express.Multer.File,
    entityType: string,
    entityId?: number,
    tenantId?: number,
    metadata?: any
  ) {
    if (!file.buffer) {
      throw new Error("File buffer is required");
    }

    const bucketName = process.env.AWS_S3_BUCKET;
    if (!bucketName) {
      throw new Error("AWS_S3_BUCKET is not configured");
    }

    // Generate unique file key
    const fileKey = `file-uploads/${uuidv4()}-${file.originalname}`;
    const filename = `${uuidv4()}-${file.originalname}`;

    // Upload to S3
    const uploadParams = {
      Bucket: bucketName,
      Key: fileKey,
      Body: file.buffer,
      ContentType: file.mimetype,
    };

    const s3Result = await new Promise<AWS.S3.ManagedUpload.SendData>(
      (resolve, reject) => {
        s3.upload(uploadParams, (err: Error, data: AWS.S3.ManagedUpload.SendData) => {
          if (err) {
            return reject(err);
          }
          resolve(data);
        });
      }
    );

    const fileUrl = s3Result.Location;

    // Create database record
    const fileUpload = await FileUploadRepository.create({
      filename,
      originalName: file.originalname,
      path: fileKey,
      url: fileUrl,
      mimetype: file.mimetype,
      size: file.size,
      metadata,
      entityType,
      entityId,
      tenantId,
    });

    return fileUpload;
  }

  static async getFile(id: number) {
    return FileUploadRepository.findById(id);
  }

  static async getFilesByEntity(entityType: string, entityId: number) {
    return FileUploadRepository.findByEntity(entityType, entityId);
  }

  static async getFilesByTenant(tenantId: number) {
    return FileUploadRepository.findByTenant(tenantId);
  }

  static async deleteFile(id: number) {
    const file = await FileUploadRepository.findById(id);
    if (!file) {
      throw new Error("File not found");
    }

    // Delete database record
    return FileUploadRepository.delete(id);
  }

  static async updateFileMetadata(id: number, metadata: any) {
    return FileUploadRepository.update(id, { metadata });
  }
}
