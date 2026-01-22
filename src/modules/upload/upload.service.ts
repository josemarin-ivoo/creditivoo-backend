import AWS from "aws-sdk";
import { v4 as uuidv4 } from "uuid";
import { UploadModel } from "@models/UploadModel";
import { TenantRepository } from "../tenant/tenant.repository";
 
AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION,
});

const s3 = new AWS.S3();
const uploadModel = new UploadModel();
 
export class UploadService {
  public static async uploadFile(file: any): Promise<any> {
    try {
      const bucketName = process.env.AWS_S3_BUCKET;
      const fileKey = `${uuidv4()}`;

      if (!file.base64Content) {
        throw new Error("File content is missing");
      }

      const fileBuffer = Buffer.from(file.base64Content, "base64");

      const params = {
        Bucket: bucketName!,
        Key: fileKey,
        Body: fileBuffer,
        ContentType: file.mimetype,
      };

      const newFileUrl = await new Promise((resolve, reject) => {
        s3.upload(params, (err: any, data: any) => {
          if (err) {
            return reject(err);
          }
          resolve(data.Location);
        });
      });

      return {
        url: newFileUrl,
        filename: file.originalname,
        mimetype: file.mimetype,
        size: 0,
        path: fileKey,
      };
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  public static async createUpload(
    fileData: any,
    userId: number,
    tenantId?: number,
    resourceType?: string
  ): Promise<any> {
    try {
      // TODO: get imagesKey from tenant so we can use it as folder prefix
      const tenantImagesKey = "credisalud";
      const bucketName = process.env.AWS_S3_BUCKET;

      // Use tenant imagesKey as folder prefix if available
      const fileKey = tenantImagesKey
        ? `${tenantImagesKey}/${uuidv4()}`
        : `${uuidv4()}`;

      // Check if we actually need base64 conversion
      let fileBuffer: Buffer;
      if (fileData.base64Content) {
        fileBuffer = Buffer.from(fileData.base64Content, "base64");
      } else if (fileData.buffer) {
        // If we have a buffer directly, use it
        fileBuffer = fileData.buffer;
      } else {
        throw new Error("File content is missing");
      }

      const params = {
        Bucket: bucketName!,
        Key: fileKey,
        Body: fileBuffer,
        ContentType: fileData.mimetype,
      };

      const newFileUrl = await new Promise((resolve, reject) => {
        s3.upload(params, (err: any, data: any) => {
          if (err) {
            return reject(err);
          }
          resolve(data.Location);
        });
      });

      const uploadRecord = await uploadModel.createUpload({
        userId,
        filename: fileData.originalname,
        path: fileKey,
        url: newFileUrl,
        mimetype: fileData.mimetype,
        size: fileBuffer.length,
        tenantId,
        resourceType: resourceType || "BRAND",
        isPublic: false,
      });

      return {
        url: newFileUrl,
        filename: fileData.originalname,
        mimetype: fileData.mimetype,
        size: fileBuffer.length,
        path: fileKey,
        id: uploadRecord.id,
      };
    } catch (error) {
      console.error("Error in createUpload:", error);
      throw error;
    }
  }
}
