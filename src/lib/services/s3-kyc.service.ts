import AWS from "aws-sdk";
import { v4 as uuidv4 } from "uuid";

// Initialize AWS S3 with signature version 4
AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION,
  signatureVersion: "v4",
});

const s3 = new AWS.S3({
  signatureVersion: "v4",
});

export type KycDocumentType = "document-front" | "document-back" | "selfie";

export interface KycUploadResult {
  url: string;
  s3Key: string;
  filename: string;
  mimetype: string;
  size: number;
}

export class S3KycService {
  /**
   * Upload KYC document to S3
   * Structure: kyc/{userId}/document-front.jpg, kyc/{userId}/document-back.jpg, kyc/{userId}/selfie.jpg
   */
  static async uploadKycDocument(
    userId: number,
    file: Express.Multer.File,
    documentType: KycDocumentType
  ): Promise<KycUploadResult> {
    if (!file.buffer) {
      throw new Error("File buffer is required");
    }

    const bucketName = process.env.AWS_S3_BUCKET;
    if (!bucketName) {
      throw new Error("AWS_S3_BUCKET is not configured");
    }

    // Validate file type (must be image)
    const allowedMimeTypes = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/webp",
    ];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new Error(
        `Invalid file type. Allowed types: ${allowedMimeTypes.join(", ")}`
      );
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      throw new Error(
        `File size exceeds maximum allowed size of ${maxSize / 1024 / 1024}MB`
      );
    }

    // Get file extension from mimetype
    const extension =
      file.mimetype === "image/jpeg" || file.mimetype === "image/jpg"
        ? "jpg"
        : file.mimetype === "image/png"
          ? "png"
          : "webp";

    // Generate S3 key: kyc/{userId}/document-front.{ext}
    const s3Key = `kyc/${userId}/${documentType}.${extension}`;

    // Upload to S3
    const uploadParams = {
      Bucket: bucketName,
      Key: s3Key,
      Body: file.buffer,
      ContentType: file.mimetype,
      // Make files private by default (can be changed if needed)
      ACL: "private" as const,
    };

    const s3Result = await new Promise<AWS.S3.ManagedUpload.SendData>(
      (resolve, reject) => {
        s3.upload(
          uploadParams,
          (err: Error, data: AWS.S3.ManagedUpload.SendData) => {
            if (err) {
              return reject(err);
            }
            resolve(data);
          }
        );
      }
    );

    return {
      url: s3Result.Location,
      s3Key,
      filename: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
    };
  }

  /**
   * Get presigned URL for private S3 object (valid for 1 hour)
   */
  static async getPresignedUrl(
    s3Key: string,
    expiresIn: number = 3600
  ): Promise<string> {
    const bucketName = process.env.AWS_S3_BUCKET;
    if (!bucketName) {
      throw new Error("AWS_S3_BUCKET is not configured");
    }

    return s3.getSignedUrlPromise("getObject", {
      Bucket: bucketName,
      Key: s3Key,
      Expires: expiresIn,
    });
  }

  /**
   * Delete KYC document from S3
   */
  static async deleteKycDocument(s3Key: string): Promise<void> {
    const bucketName = process.env.AWS_S3_BUCKET;
    if (!bucketName) {
      throw new Error("AWS_S3_BUCKET is not configured");
    }

    await s3
      .deleteObject({
        Bucket: bucketName,
        Key: s3Key,
      })
      .promise();
  }

  /**
   * Download file from S3 and return as Buffer
   */
  static async getFileAsBuffer(s3Key: string): Promise<Buffer> {
    const bucketName = process.env.AWS_S3_BUCKET;
    if (!bucketName) {
      throw new Error("AWS_S3_BUCKET is not configured");
    }

    const result = await s3
      .getObject({
        Bucket: bucketName,
        Key: s3Key,
      })
      .promise();

    if (!result.Body) {
      throw new Error("File not found in S3");
    }

    return result.Body as Buffer;
  }

  /**
   * Get mimetype from S3 key extension
   */
  static getMimetypeFromKey(s3Key: string): string {
    const extension = s3Key.split(".").pop()?.toLowerCase();
    switch (extension) {
      case "jpg":
      case "jpeg":
        return "image/jpeg";
      case "png":
        return "image/png";
      case "webp":
        return "image/webp";
      default:
        return "image/jpeg";
    }
  }
}
