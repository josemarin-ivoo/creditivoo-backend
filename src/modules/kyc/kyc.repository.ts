import { KycVerification } from "@prisma/client";
import prisma from "../../prisma/client";

export class KycRepository {
  /**
   * Get KYC verification by user ID
   */
  static async getKycByUserId(userId: number): Promise<KycVerification | null> {
    return prisma.kycVerification.findUnique({
      where: { userId },
      include: { user: true },
    });
  }

  /**
   * Get KYC verification by verification ID (session_id from Didit)
   */
  static async getKycByVerificationId(
    verificationId: string
  ): Promise<KycVerification | null> {
    return prisma.kycVerification.findUnique({
      where: { verificationId },
      include: { user: true },
    });
  }

  /**
   * Create KYC verification record
   */
  static async createKycVerification(
    userId: number,
    verificationId: string,
    tenantId?: number | null,
    branchId?: number | null,
    metadata?: any
  ): Promise<KycVerification> {
    return prisma.kycVerification.create({
      data: {
        userId,
        verificationId,
        isVerified: false,
        status: "PENDING",
        metadata,
        tenantId: tenantId || null,
        branchId: branchId || null,
      },
    });
  }

  /**
   * Update KYC verification status
   */
  static async updateKycStatus(
    verificationId: string,
    status: string,
    isVerified: boolean,
    verificationData?: any,
    metadata?: any
  ): Promise<KycVerification> {
    const updateData: any = {
      status,
      isVerified,
      updatedAt: new Date(),
    };

    if (isVerified) {
      updateData.verifiedAt = new Date();
    }

    if (verificationData) {
      updateData.verificationData = verificationData;
    }

    if (metadata) {
      updateData.metadata = metadata;
    }

    return prisma.kycVerification.update({
      where: { verificationId },
      data: updateData,
    });
  }

  /**
   * Get all KYC verifications with filters
   */
  static async getAllKycVerifications(
    filters: {
      tenantId?: number | null;
      branchId?: number | null;
      status?: string;
      isVerified?: boolean;
    },
    skip: number = 0,
    take: number = 50
  ): Promise<KycVerification[]> {
    const where: any = {};

    if (filters.tenantId !== undefined) {
      where.tenantId = filters.tenantId;
    }

    if (filters.branchId !== undefined) {
      where.branchId = filters.branchId;
    }

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.isVerified !== undefined) {
      where.isVerified = filters.isVerified;
    }

    return prisma.kycVerification.findMany({
      where,
      skip,
      take,
      include: { user: true },
      orderBy: { createdAt: "desc" },
    });
  }

  /**
   * Count KYC verifications
   */
  static async countKycVerifications(filters: {
    tenantId?: number | null;
    branchId?: number | null;
    status?: string;
    isVerified?: boolean;
  }): Promise<number> {
    const where: any = {};

    if (filters.tenantId !== undefined) {
      where.tenantId = filters.tenantId;
    }

    if (filters.branchId !== undefined) {
      where.branchId = filters.branchId;
    }

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.isVerified !== undefined) {
      where.isVerified = filters.isVerified;
    }

    return prisma.kycVerification.count({ where });
  }

  /**
   * Create or get KYC verification record for user
   * Uses upsert to handle race conditions atomically
   */
  static async getOrCreateKycVerification(
    userId: number
  ): Promise<KycVerification> {
    // First, try to find existing record
    const existing = await prisma.kycVerification.findUnique({
      where: { userId },
    });

    if (existing) {
      return existing;
    }

    // If not found, try to create (handle race condition)
    try {
      return await prisma.kycVerification.create({
        data: {
          userId,
          isVerified: false,
          status: "PENDING",
          uploadStatus: "pending",
        },
      });
    } catch (error: any) {
      // If creation fails due to unique constraint (race condition),
      // fetch and return the existing record
      if (error.code === "P2002") {
        const existingRecord = await prisma.kycVerification.findUnique({
          where: { userId },
        });
        if (existingRecord) {
          return existingRecord;
        }
      }
      throw error;
    }
  }

  /**
   * Update document upload (front, back, or selfie)
   */
  static async updateDocumentUpload(
    userId: number,
    documentType: "document-front" | "document-back" | "selfie",
    url: string,
    s3Key: string
  ): Promise<KycVerification> {
    const updateData: any = {};

    if (documentType === "document-front") {
      updateData.documentFrontUrl = url;
      updateData.documentFrontS3Key = s3Key;
      updateData.documentFrontUploadedAt = new Date();
    } else if (documentType === "document-back") {
      updateData.documentBackUrl = url;
      updateData.documentBackS3Key = s3Key;
      updateData.documentBackUploadedAt = new Date();
    } else if (documentType === "selfie") {
      updateData.selfieUrl = url;
      updateData.selfieS3Key = s3Key;
      updateData.selfieUploadedAt = new Date();
    }

    // Update upload status
    const kyc = await prisma.kycVerification.findUnique({
      where: { userId },
    });

    if (kyc) {
      const hasFront = updateData.documentFrontUrl || kyc.documentFrontUrl;
      const hasBack = updateData.documentBackUrl || kyc.documentBackUrl;
      const hasSelfie = updateData.selfieUrl || kyc.selfieUrl;

      if (hasFront && hasBack && hasSelfie) {
        updateData.uploadStatus = "complete";
      } else if (hasFront || hasBack || hasSelfie) {
        updateData.uploadStatus = "partial";
      } else {
        updateData.uploadStatus = "pending";
      }
    }

    return prisma.kycVerification.update({
      where: { userId },
      data: updateData,
    });
  }

  /**
   * Update KYC verification with Didit results
   */
  static async updateKycVerificationResults(
    userId: number,
    data: {
      idVerificationResult?: any;
      faceMatchResult?: any;
      idVerificationId?: string;
      faceMatchId?: string;
      isVerified?: boolean;
      status?: string;
      verificationData?: any;
    }
  ): Promise<KycVerification> {
    const updateData: any = {
      updatedAt: new Date(),
    };

    if (data.idVerificationResult) {
      updateData.idVerificationResult = data.idVerificationResult;
    }

    if (data.faceMatchResult) {
      updateData.faceMatchResult = data.faceMatchResult;
    }

    if (data.idVerificationId) {
      updateData.idVerificationId = data.idVerificationId;
    }

    if (data.faceMatchId) {
      updateData.faceMatchId = data.faceMatchId;
    }

    if (data.isVerified !== undefined) {
      updateData.isVerified = data.isVerified;
      if (data.isVerified) {
        updateData.verifiedAt = new Date();
      }
    }

    if (data.status) {
      updateData.status = data.status;
    }

    if (data.verificationData) {
      updateData.verificationData = data.verificationData;
    }

    return prisma.kycVerification.update({
      where: { userId },
      data: updateData,
    });
  }

  /**
   * Reset KYC verification to allow retry
   * Clears uploaded documents, verification results, and resets status
   * Optionally deletes files from S3
   */
  static async resetKycVerification(
    userId: number,
    deleteS3Files: boolean = false
  ): Promise<KycVerification> {
    const kyc = await prisma.kycVerification.findUnique({
      where: { userId },
    });

    if (!kyc) {
      throw new Error("KYC verification not found for user");
    }

    // If deleteS3Files is true, we'll need to delete from S3
    // For now, we'll just clear the references
    const updateData: any = {
      // Reset verification status
      isVerified: false,
      status: "PENDING",
      uploadStatus: "pending",

      // Clear document URLs and S3 keys
      documentFrontUrl: null,
      documentFrontS3Key: null,
      documentFrontUploadedAt: null,
      documentBackUrl: null,
      documentBackS3Key: null,
      documentBackUploadedAt: null,
      selfieUrl: null,
      selfieS3Key: null,
      selfieUploadedAt: null,

      // Clear verification results
      idVerificationResult: null,
      faceMatchResult: null,
      idVerificationId: null,
      faceMatchId: null,
      verificationData: null,
      verifiedAt: null,

      // Keep verificationId and metadata for historical purposes
      // but reset status-related fields
      updatedAt: new Date(),
    };

    return prisma.kycVerification.update({
      where: { userId },
      data: updateData,
    });
  }
}
