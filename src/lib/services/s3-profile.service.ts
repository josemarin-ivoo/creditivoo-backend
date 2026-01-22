import AWS from "aws-sdk";
import { v4 as uuidv4 } from "uuid";

// Initialize AWS S3 with signature version 4
// Region must be us-east-2 for the bucket (cuota-kyc)
const awsRegion = process.env.AWS_REGION || "us-east-2";
AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: awsRegion,
  signatureVersion: "v4",
});

const s3 = new AWS.S3({
  signatureVersion: "v4",
  region: awsRegion, // Explicitly set region for S3 client
});

export interface ProfilePictureUploadResult {
  url: string;
  s3Key: string;
  filename: string;
  mimetype: string;
  size: number;
}

export class S3ProfileService {
  /**
   * Upload profile picture to S3
   * Structure: profile-pictures/{userId}/profile.{ext}
   */
  static async uploadProfilePicture(
    userId: number,
    file: Express.Multer.File
  ): Promise<ProfilePictureUploadResult> {
    console.log(`[S3_PROFILE] Starting upload for user ${userId}`, {
      hasBuffer: !!file.buffer,
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
    });

    if (!file.buffer) {
      throw new Error("File buffer is required");
    }

    const bucketName = process.env.AWS_S3_BUCKET;
    console.log(`[S3_PROFILE] Bucket name:`, bucketName);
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

    // Validate file size (max 10MB - same as KYC)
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

    // Generate S3 key: profile-pictures/{userId}/profile.{ext}
    const s3Key = `profile-pictures/${userId}/profile.${extension}`;
    console.log(`[S3_PROFILE] Generated S3 key:`, s3Key);

    // Upload to S3 (same pattern as KYC)
    const uploadParams = {
      Bucket: bucketName,
      Key: s3Key,
      Body: file.buffer,
      ContentType: file.mimetype,
    };

    console.log(`[S3_PROFILE] Upload params:`, {
      Bucket: uploadParams.Bucket,
      Key: uploadParams.Key,
      ContentType: uploadParams.ContentType,
      BodySize: file.buffer.length,
    });

    const s3Result = await new Promise<AWS.S3.ManagedUpload.SendData>(
      (resolve, reject) => {
        console.log(`[S3_PROFILE] Starting S3 upload...`);
        const upload = s3.upload(uploadParams);

        upload.on("httpUploadProgress", (progress) => {
          console.log(`[S3_PROFILE] Upload progress:`, {
            loaded: progress.loaded,
            total: progress.total,
            percentage: progress.total
              ? ((progress.loaded / progress.total) * 100).toFixed(2) + "%"
              : "N/A",
          });
        });

        upload.send(
          (err: AWS.AWSError | null, data: AWS.S3.ManagedUpload.SendData) => {
            if (err) {
              console.error(`[S3_PROFILE] Upload error:`, err);
              console.error(`[S3_PROFILE] Error details:`, {
                code: err.code,
                message: err.message,
                stack: err.stack,
              });
              return reject(err);
            }
            console.log(`[S3_PROFILE] Upload successful:`, {
              Location: data.Location,
              ETag: data.ETag,
              Bucket: data.Bucket,
              Key: data.Key,
            });
            resolve(data);
          }
        );
      }
    );

    const result = {
      url: s3Result.Location,
      s3Key,
      filename: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
    };

    console.log(`[S3_PROFILE] Returning result:`, result);
    return result;
  }

  /**
   * Delete profile picture from S3
   */
  static async deleteProfilePicture(s3Key: string): Promise<void> {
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
   * Get presigned URL for private S3 object (valid for 1 hour)
   * Uses AWS Signature Version 4
   */
  static async getPresignedUrl(
    s3Key: string,
    expiresIn: number = 3600
  ): Promise<string> {
    const bucketName = process.env.AWS_S3_BUCKET;
    if (!bucketName) {
      throw new Error("AWS_S3_BUCKET is not configured");
    }

    // Force region to us-east-2 for this bucket (cuota-kyc)
    // The bucket is in us-east-2, so we must use that region for presigned URLs
    const awsRegion = "us-east-2";

    // Create a completely new S3 instance with explicit region and credentials
    // This ensures no global config interferes
    const s3Client = new AWS.S3({
      signatureVersion: "v4",
      region: awsRegion,
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    });

    const params = {
      Bucket: bucketName,
      Key: s3Key,
      Expires: expiresIn,
    };

    console.log(`[S3_PROFILE] Generating presigned URL:`, {
      bucket: bucketName,
      key: s3Key,
      region: awsRegion,
      expiresIn,
      hasCredentials: !!(
        process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
      ),
    });

    try {
      // Ensure we use signature version 4 with correct region
      const presignedUrl = await s3Client.getSignedUrlPromise(
        "getObject",
        params
      );
      console.log(`[S3_PROFILE] Presigned URL generated successfully`);
      return presignedUrl;
    } catch (error: any) {
      console.error(`[S3_PROFILE] Error generating presigned URL:`, {
        error: error.message,
        code: error.code,
        region: awsRegion,
        bucket: bucketName,
        key: s3Key,
      });
      throw error;
    }
  }
}
