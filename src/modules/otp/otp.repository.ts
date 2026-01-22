import { OtpVerification } from "@prisma/client";
import prisma from "../../prisma/client";

export class OtpRepository {
  /**
   * Get OTP verification record by email
   */
  static async getOtpByEmail(email: string): Promise<OtpVerification | null> {
    return prisma.otpVerification.findUnique({
      where: { email },
    });
  }

  /**
   * Get OTP verification record by phone
   */
  static async getOtpByPhone(phone: string): Promise<OtpVerification | null> {
    return prisma.otpVerification.findUnique({
      where: { phone },
    });
  }

  /**
   * Get OTP verification record by user ID (for backward compatibility)
   */
  static async getOtpByUserId(userId: number): Promise<OtpVerification | null> {
    return prisma.otpVerification.findFirst({
      where: { userId },
    });
  }

  /**
   * Create or update email OTP
   */
  static async upsertEmailOtp(
    email: string,
    otpCode: string,
    expiresAt: Date
  ): Promise<OtpVerification> {
    return prisma.otpVerification.upsert({
      where: { email },
      update: {
        emailOtpCode: otpCode,
        emailOtpExpiresAt: expiresAt,
        emailOtpAttempts: 0,
        emailOtpSentAt: new Date(),
        emailOtpVerifiedAt: null,
      },
      create: {
        email,
        emailOtpCode: otpCode,
        emailOtpExpiresAt: expiresAt,
        emailOtpAttempts: 0,
        emailOtpSentAt: new Date(),
      },
    });
  }

  /**
   * Increment email OTP attempts
   */
  static async incrementEmailOtpAttempts(
    email: string
  ): Promise<OtpVerification> {
    const otpRecord = await prisma.otpVerification.findUnique({
      where: { email },
    });

    if (!otpRecord) {
      throw new Error("OTP record not found");
    }

    return prisma.otpVerification.update({
      where: { email },
      data: {
        emailOtpAttempts: (otpRecord.emailOtpAttempts || 0) + 1,
      },
    });
  }

  /**
   * Mark email OTP as verified
   */
  static async markEmailOtpAsVerified(email: string): Promise<OtpVerification> {
    return prisma.otpVerification.update({
      where: { email },
      data: {
        emailOtpVerifiedAt: new Date(),
        emailOtpCode: null,
        emailOtpExpiresAt: null,
      },
    });
  }

  /**
   * Clear email OTP (after successful verification or expiration)
   */
  static async clearEmailOtp(email: string): Promise<void> {
    await prisma.otpVerification.update({
      where: { email },
      data: {
        emailOtpCode: null,
        emailOtpExpiresAt: null,
        emailOtpAttempts: 0,
      },
    });
  }

  /**
   * Create or update SMS OTP
   */
  static async upsertSmsOtp(
    phone: string,
    otpCode: string,
    expiresAt: Date
  ): Promise<OtpVerification> {
    return prisma.otpVerification.upsert({
      where: { phone },
      update: {
        smsOtpCode: otpCode,
        smsOtpExpiresAt: expiresAt,
        smsOtpAttempts: 0,
        smsOtpSentAt: new Date(),
        smsOtpVerifiedAt: null,
      },
      create: {
        phone,
        smsOtpCode: otpCode,
        smsOtpExpiresAt: expiresAt,
        smsOtpAttempts: 0,
        smsOtpSentAt: new Date(),
      },
    });
  }

  /**
   * Increment SMS OTP attempts
   */
  static async incrementSmsOtpAttempts(
    phone: string
  ): Promise<OtpVerification> {
    const otpRecord = await prisma.otpVerification.findUnique({
      where: { phone },
    });

    if (!otpRecord) {
      throw new Error("OTP record not found");
    }

    return prisma.otpVerification.update({
      where: { phone },
      data: {
        smsOtpAttempts: (otpRecord.smsOtpAttempts || 0) + 1,
      },
    });
  }

  /**
   * Mark SMS OTP as verified
   */
  static async markSmsOtpAsVerified(phone: string): Promise<OtpVerification> {
    return prisma.otpVerification.update({
      where: { phone },
      data: {
        smsOtpVerifiedAt: new Date(),
        smsOtpCode: null,
        smsOtpExpiresAt: null,
      },
    });
  }

  /**
   * Clear SMS OTP (after successful verification or expiration)
   */
  static async clearSmsOtp(phone: string): Promise<void> {
    await prisma.otpVerification.update({
      where: { phone },
      data: {
        smsOtpCode: null,
        smsOtpExpiresAt: null,
        smsOtpAttempts: 0,
      },
    });
  }

  /**
   * Link OtpVerification to userId (after user registration)
   * This method handles the case where email and phone might be in the same or different records
   */
  static async linkOtpToUserId(
    email: string,
    phone: string,
    userId: number
  ): Promise<void> {
    await prisma.$transaction(async (tx: any) => {
      // Try to find existing record by email
      const emailOtp = await tx.otpVerification.findUnique({
        where: { email },
      });

      // Try to find existing record by phone
      const phoneOtp = await tx.otpVerification.findUnique({
        where: { phone },
      });

      // If both exist and are the same record, just update userId
      if (emailOtp && phoneOtp && emailOtp.id === phoneOtp.id) {
        await tx.otpVerification.update({
          where: { id: emailOtp.id },
          data: { userId },
        });
      } else if (emailOtp && !phoneOtp) {
        // Only email record exists, update it with phone and userId
        await tx.otpVerification.update({
          where: { email },
          data: { userId, phone },
        });
      } else if (phoneOtp && !emailOtp) {
        // Only phone record exists, update it with email and userId
        await tx.otpVerification.update({
          where: { phone },
          data: { userId, email },
        });
      } else if (emailOtp && phoneOtp && emailOtp.id !== phoneOtp.id) {
        // Both exist but are different records - merge them
        // First delete the phone record to avoid unique constraint violation
        await tx.otpVerification.delete({
          where: { phone },
        });
        // Then update email record with phone and userId
        await tx.otpVerification.update({
          where: { email },
          data: { userId, phone },
        });
      } else {
        // Neither exists, create new record
        await tx.otpVerification.create({
          data: {
            email,
            phone,
            userId,
          },
        });
      }
    });
  }

  /**
   * Password Reset OTP Methods
   */

  /**
   * Create or update password reset OTP
   */
  static async upsertPasswordResetOtp(
    email: string,
    otpCode: string,
    expiresAt: Date
  ): Promise<OtpVerification> {
    return prisma.otpVerification.upsert({
      where: { email },
      update: {
        passwordResetOtpCode: otpCode,
        passwordResetOtpExpiresAt: expiresAt,
        passwordResetOtpAttempts: 0,
        passwordResetOtpSentAt: new Date(),
        passwordResetOtpVerifiedAt: null,
      },
      create: {
        email,
        passwordResetOtpCode: otpCode,
        passwordResetOtpExpiresAt: expiresAt,
        passwordResetOtpAttempts: 0,
        passwordResetOtpSentAt: new Date(),
      },
    });
  }

  /**
   * Increment password reset OTP attempts
   */
  static async incrementPasswordResetOtpAttempts(
    email: string
  ): Promise<OtpVerification> {
    const otpRecord = await prisma.otpVerification.findUnique({
      where: { email },
    });

    if (!otpRecord) {
      throw new Error("OTP record not found");
    }

    return prisma.otpVerification.update({
      where: { email },
      data: {
        passwordResetOtpAttempts: (otpRecord.passwordResetOtpAttempts || 0) + 1,
      },
    });
  }

  /**
   * Mark password reset OTP as verified
   */
  static async markPasswordResetOtpAsVerified(
    email: string
  ): Promise<OtpVerification> {
    return prisma.otpVerification.update({
      where: { email },
      data: {
        passwordResetOtpVerifiedAt: new Date(),
        passwordResetOtpCode: null,
        passwordResetOtpExpiresAt: null,
      },
    });
  }

  /**
   * Clear password reset OTP (after successful verification or expiration)
   */
  static async clearPasswordResetOtp(email: string): Promise<void> {
    await prisma.otpVerification.update({
      where: { email },
      data: {
        passwordResetOtpCode: null,
        passwordResetOtpExpiresAt: null,
        passwordResetOtpAttempts: 0,
      },
    });
  }
}
