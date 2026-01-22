import { mapUserResponse } from "../../response/UserMapper";
import {
  comparePassword,
  generateToken,
  generateRefreshToken,
  verifyRefreshToken,
  hashPassword,
  generateResetToken,
  generateResetTokenExpiry,
} from "../../utils/auth.util";
import { PasswordResetTokenModel } from "../../models/PasswordResetTokenModel";
import { SESMailer } from "../../lib/sesMailer";
import { AuthRepository } from "./auth.repository";
import type { RegisterUserData, UpdateCustomerData } from "./auth.types";
import { PurchaseStatus, RoleName, UserStatus } from "@prisma/client";
import { UserService } from "../user/user.service";
import { OtpRepository } from "../otp/otp.repository";
import { OtpService } from "../otp/otp.service";
import { PurchaseRepository } from "../purchase/purchase.repository";

const passwordResetTokenModel = new PasswordResetTokenModel();

export class AuthService {
  public static async register(
    { email, phone, password }: RegisterUserData,
    tenantId: number
  ) {
    try {
      // Normalize email and phone
      email = email.trim().toLowerCase();
      phone = phone.trim();

      // Verify that email OTP has been verified
      const emailOtp = await OtpRepository.getOtpByEmail(email);
      if (!emailOtp || !emailOtp.emailOtpVerifiedAt) {
        throw new Error("Email must be verified before registration");
      }

      // Verify that phone OTP has been verified
      const phoneOtp = await OtpRepository.getOtpByPhone(phone);
      if (!phoneOtp || !phoneOtp.smsOtpVerifiedAt) {
        console.log("Phone must be verified before registration", {
          email,
          phone,
          password,
        });
        console.log("Phone OTP:", phoneOtp);
        throw new Error("Phone must be verified before registration");
      }

      // Check if user with this email already exists
      const existingUserByEmail = await AuthRepository.findUserByEmail(email);
      if (existingUserByEmail) {
        throw new Error("A user with this email already exists");
      }

      // Check if user with this phone already exists
      const existingUserByPhone = await AuthRepository.findUserByPhone(phone);
      if (existingUserByPhone) {
        throw new Error("A user with this phone already exists");
      }

      // Validate password
      if (password.length < 6) {
        throw new Error("Password must be at least 6 characters");
      }
      if (password.length > 25) {
        throw new Error("Password must be less than 25 characters");
      }

      // Get role
      const role = await AuthRepository.findRoleByName(RoleName.CUSTOMER);
      if (!role) {
        throw new Error("Role not found");
      }

      // Hash password
      const hashedPassword = await hashPassword(password);

      // Generate username from email
      const emailPrefix = email.split("@")[0];
      const randomSuffix = Math.random().toString(36).slice(-5);
      const username = `${emailPrefix}${randomSuffix}`;

      // Create user with verified email and phone
      const user = await AuthRepository.createUser({
        email,
        phone,
        password: hashedPassword,
        username,
        roleId: role.id,
        isFirstLogin: true,
        tenantId: tenantId,
        isEmailVerified: true,
        isPhoneVerified: true,
        emailVerifiedAt: new Date(),
        phoneVerifiedAt: new Date(),
        status: UserStatus.REGISTERED,
      });

      // Link OtpVerification to userId
      await OtpRepository.linkOtpToUserId(email, phone, user.id);

      const token = generateToken(user);
      const refreshToken = generateRefreshToken(user.id);

      return { user: await mapUserResponse(user), token, refreshToken };
    } catch (error: any) {
      console.log("Register error:", error);
      if (error instanceof Error) {
        throw new Error(error.message);
      }
      throw new Error("An error occurred during registration");
    }
  }

  public static async resetPassword(email: string, password: string) {
    try {
      const user = await AuthRepository.findUserByEmail(email);

      if (!user) {
        throw new Error("User not found");
      }

      const hashedPassword = await hashPassword(password);
      await AuthRepository.updateUserPassword(user.id, hashedPassword);

      const token = generateToken(user);
      const refreshToken = generateRefreshToken(user.id);

      return { user: await mapUserResponse(user), token, refreshToken };
    } catch (error: any) {
      console.error("Password reset error:", error);

      if (error instanceof Error) {
        throw new Error(error.message);
      }
      throw new Error("An error occurred while resetting the password");
    }
  }

  public static async updateCustomerData(
    email: string,
    userData: UpdateCustomerData
  ) {
    try {
      const user = await AuthRepository.updateUserByEmail(email, userData);
      return await mapUserResponse(user);
    } catch (error: any) {
      throw new Error(error);
    }
  }

  public static async login(email: string, password: string) {
    try {
      if (!email || !password) {
        throw new Error("Email and password must be provided");
      }

      // trim and lowercase email
      email = email.trim();
      password = password.trim();

      const user: any = await AuthRepository.findUserByEmail(email);

      if (!user) {
        throw new Error("Invalid email or password");
      }

      const isMatch = await comparePassword(password, user.password);

      if (!isMatch) {
        console.error("Invalid email or password");
        throw new Error("Invalid email or password");
      }

      const token = generateToken(user);
      const refreshToken = generateRefreshToken(user.id);

      if (user.role.name === RoleName.CUSTOMER) {
        user.pendingPayment = await UserService.userPendingPayment(user.id);
        user.overduePayment = await UserService.userOverduePayment(user.id);
      }

      return {
        user: {
          ...user,
          role: user.role.name,
        },
        token,
        refreshToken,
      };
    } catch (error: any) {
      throw new Error(error);
    }
  }

  public static async generateAutoPassword() {
    const password = Math.random().toString(36).slice(-8);
    return password;
  }

  public static async generateTokenByEmail(email: string) {
    if (!email) {
      throw new Error("Email must be provided");
    }

    const user = await AuthRepository.findUserByEmail(email);

    if (!user) {
      throw new Error("User not found");
    }

    const token = generateToken(user);
    return token;
  }

  public static async getMe(userId: number) {
    const user: any = await AuthRepository.findUserById(userId);
    if (!user) {
      throw new Error("User not found");
    }

    // Add pending and overdue payments for customers
    if (user.role?.name === RoleName.CUSTOMER) {
      user.pendingPayment = await UserService.userPendingPayment(user.id);
      user.overduePayment = await UserService.userOverduePayment(user.id);
      user.hasPassDuePayments = await UserService.hasPassDuePayments(user.id);
      user.outstandingBalance = await UserService.getOutstandingBalance(
        user.id
      );
    }

    const hasPurchasePendingInvoice = user.purchases.some(
      (purchase: any) => purchase.status === PurchaseStatus.PENDING_INVOICE
    );

    const hasPurchaseInProgress = user.purchases.some(
      (purchase: any) => purchase.status === PurchaseStatus.IN_PROGRESS
    );

    //
    // Map user response with all fields including credit info
    const mappedUser = await mapUserResponse({
      ...user,
      role: user.role || null,
      purchases: user.purchases,
      hasPurchasePendingInvoice: hasPurchasePendingInvoice,
      hasPurchaseInProgress: hasPurchaseInProgress,
      isPlusUser: user.isPlusUser,
    });

    console.log(`[GET_ME] User ${userId} credit info in response:`, {
      creditLimit: mappedUser.creditLimit,
      creditUsed: mappedUser.creditUsed,
      creditAvailable: mappedUser.creditAvailable,
      creditStatus: mappedUser.creditStatus,
      hasActiveCredit: mappedUser.hasActiveCredit,
    });

    if (
      user.role?.name !== RoleName.CUSTOMER &&
      user.customRole?.accessControls
    ) {
      const acl: Record<string, string[]> = {};

      for (const accessControl of user.customRole.accessControls) {
        // Check if actions exists and is not empty
        const actions = accessControl.actions;

        if (actions && Array.isArray(actions) && actions.length > 0) {
          acl[accessControl.screenName] = actions;
        }
      }

      console.log(`[GET_ME] Final ACL for user ${userId}:`, acl);

      (mappedUser as any).acl = acl;
    }

    return mappedUser;
  }

  public static async forgotPassword(email: string) {
    try {
      const user = await AuthRepository.findUserByEmail(email);

      if (!user) {
        return {
          message:
            "If an account with that email exists, a password reset link has been sent.",
        };
      }

      // Generate reset token and expiry
      const resetToken = generateResetToken();
      const expiresAt = generateResetTokenExpiry();

      // Invalidate any existing tokens for this email
      await passwordResetTokenModel.invalidateAllTokensForEmail(email);

      // Create new reset token
      await passwordResetTokenModel.createToken(email, resetToken, expiresAt);

      // Send password reset email
      const resetUrl = process.env.FRONTEND_URL || "http://localhost:3000";
      await SESMailer.sendPasswordResetEmail(
        email,
        resetToken,
        `${resetUrl}/reset-password`,
        user?.name ?? undefined
      );

      return {
        message:
          "If an account with that email exists, a password reset link has been sent.",
      };
    } catch (error) {
      console.error("Error in forgotPassword:", error);
      return {
        message:
          "If an account with that email exists, a password reset link has been sent.",
      };
    }
  }

  public static async resetPasswordWithToken(
    token: string,
    newPassword: string
  ) {
    try {
      // Find the reset token
      const resetToken = await passwordResetTokenModel.findValidToken(token);

      if (!resetToken) {
        throw new Error("Invalid or expired reset token");
      }

      // Find the user by email
      const user = await AuthRepository.findUserByEmail(resetToken.email);

      if (!user) {
        throw new Error("User not found");
      }

      // Hash the new password
      const hashedPassword = await hashPassword(newPassword);

      // Update the user's password
      await AuthRepository.updateUserPassword(user.id, hashedPassword);

      // Mark the token as used
      await passwordResetTokenModel.invalidateToken(resetToken.token);

      // Invalidate all other tokens for this email
      await passwordResetTokenModel.invalidateAllTokensForEmail(
        resetToken.email
      );

      const authToken = generateToken(user);
      const refreshToken = generateRefreshToken(user.id);

      return { user: mapUserResponse(user), token: authToken, refreshToken };
    } catch (error: any) {
      console.error("Password reset error:", error);

      if (error instanceof Error) {
        throw new Error(error.message);
      }
      throw new Error("An error occurred while resetting the password");
    }
  }

  public static async forgotPasswordOtp(email: string) {
    try {
      const result = await OtpService.sendPasswordResetOTP(email);
      return {
        message: result.message,
        expiresAt: result.expiresAt,
        expiresInSeconds: result.expiresInSeconds,
        cooldownSeconds: result.cooldownSeconds,
        canResendAt: result.canResendAt,
      };
    } catch (error: any) {
      console.error("Error in forgotPasswordOtp:", error);
      throw new Error(error.message || "Failed to send password reset OTP");
    }
  }

  public static async resetPasswordWithOtp(
    email: string,
    otpCode: string,
    newPassword: string
  ) {
    try {
      // Verify OTP code
      const otpResult = await OtpService.verifyPasswordResetOTP(email, otpCode);

      if (!otpResult.verified) {
        throw new Error(otpResult.message);
      }

      // Find the user by email
      const user = await AuthRepository.findUserByEmail(email);

      if (!user) {
        throw new Error("User not found");
      }

      // Validate password
      if (newPassword.length < 6) {
        throw new Error("New password must be at least 6 characters");
      }

      if (newPassword.length > 25) {
        throw new Error("New password must be less than 25 characters");
      }

      // Hash the new password
      const hashedPassword = await hashPassword(newPassword);

      // Update the user's password
      await AuthRepository.updateUserPassword(user.id, hashedPassword);

      // Clear password reset OTP
      await OtpRepository.clearPasswordResetOtp(email);

      const authToken = generateToken(user);
      const refreshToken = generateRefreshToken(user.id);

      return { user: mapUserResponse(user), token: authToken, refreshToken };
    } catch (error: any) {
      console.error("Password reset OTP error:", error);

      if (error instanceof Error) {
        throw new Error(error.message);
      }
      throw new Error("An error occurred while resetting the password");
    }
  }

  public static async changePassword(
    userId: number,
    currentPassword: string,
    newPassword: string
  ) {
    try {
      if (!currentPassword || !newPassword) {
        throw new Error("Current password and new password are required");
      }

      if (newPassword.length > 25) {
        throw new Error("New password must be less than 25 characters");
      }

      if (newPassword.length < 6) {
        throw new Error("New password must be at least 6 characters");
      }

      // Find the user by ID
      const user = await AuthRepository.findUserById(userId);

      if (!user) {
        throw new Error("User not found");
      }

      if (!user.password) {
        throw new Error("User does not have a password");
      }

      // Verify current password
      const isMatch = await comparePassword(currentPassword, user.password);

      if (!isMatch) {
        throw new Error("Current password is incorrect");
      }

      // Check if new password is different from current password
      const isSamePassword = await comparePassword(newPassword, user.password);
      if (isSamePassword) {
        throw new Error("New password must be different from current password");
      }

      // Hash the new password
      const hashedPassword = await hashPassword(newPassword);

      // Update the user's password
      await AuthRepository.updateUserPassword(user.id, hashedPassword);

      return {
        message: "Password changed successfully",
      };
    } catch (error: any) {
      console.error("Change password error:", error);

      if (error instanceof Error) {
        throw new Error(error.message);
      }
      throw new Error("An error occurred while changing the password");
    }
  }

  /**
   * Complete user registration
   * Updates user with password, name, lastname, document and changes status to REGISTERED
   */
  public static async completeRegistration(
    userId: number,
    data: {
      password: string;
      confirmationPassword: string;
      name: string;
      lastname: string;
      document: string;
    }
  ) {
    try {
      // Find the user
      const user = await AuthRepository.findUserById(userId);

      if (!user) {
        throw new Error("User not found");
      }

      // Verify email is verified
      if (!user.isEmailVerified) {
        throw new Error(
          "Email must be verified before completing registration"
        );
      }

      // Validate password length
      if (data.password.length > 25) {
        throw new Error("Password must be less than 25 characters");
      }

      if (data.password.length < 6) {
        throw new Error("Password must be at least 6 characters");
      }

      // Hash the password
      const hashedPassword = await hashPassword(data.password);

      // Get or assign role (CUSTOMER by default)
      let roleId = user.roleId;
      if (!roleId) {
        const role = await AuthRepository.findRoleByName(RoleName.CUSTOMER);
        if (!role) {
          throw new Error("Customer role not found");
        }
        roleId = role.id;
      }

      // Generate username if not exists
      let username = user.username;
      if (!username) {
        const emailPrefix = user.email.split("@")[0];
        const randomSuffix = Math.random().toString(36).slice(-5);
        username = `${emailPrefix}${randomSuffix}`;
      }

      // Update user with all registration data
      const updatedUser = await AuthRepository.updateUserById(userId, {
        password: hashedPassword,
        name: data.name,
        lastname: data.lastname,
        document: data.document,
        username,
        roleId,
        status: UserStatus.REGISTERED,
        isFirstLogin: true,
      });

      // Get updated user with relations
      const userWithRelations = await AuthRepository.findUserById(userId);

      const token = generateToken(userWithRelations!);
      const refreshToken = generateRefreshToken(userWithRelations!.id);

      return {
        user: await mapUserResponse(userWithRelations!),
        token,
        refreshToken,
        message: "Registration completed successfully",
      };
    } catch (error: any) {
      console.error("Complete registration error:", error);

      if (error instanceof Error) {
        throw new Error(error.message);
      }
      throw new Error("An error occurred while completing registration");
    }
  }

  /**
   * Update user profile
   * Allows users to update their own profile information
   */
  public static async refreshToken(refreshToken: string) {
    try {
      // Verify the refresh token
      const { userId } = verifyRefreshToken(refreshToken);

      // Find the user
      const user = await AuthRepository.findUserById(userId);

      if (!user) {
        throw new Error("User not found");
      }

      // Generate new access token
      const token = generateToken(user);
      const newRefreshToken = generateRefreshToken(user.id);

      return {
        token,
        refreshToken: newRefreshToken,
      };
    } catch (error: any) {
      console.error("Refresh token error:", error);

      if (error instanceof Error) {
        throw new Error(error.message);
      }
      throw new Error("An error occurred while refreshing token");
    }
  }

  public static async updateProfile(
    userId: number,
    data: {
      name?: string;
      lastname?: string;
      phone?: string;
      secondaryPhone?: string;
      address?: string;
      dob?: string;
      gender?: string;
      enableFaceIdCheck?: boolean;
      enableBiometricCheck?: boolean;
      profession?: string;
    }
  ) {
    try {
      // Find the user
      const user = await AuthRepository.findUserById(userId);

      if (!user) {
        throw new Error("User not found");
      }
      // Prepare update data
      const updateData: any = {};
      if (data.name !== undefined) updateData.name = data.name;
      if (data.lastname !== undefined) updateData.lastname = data.lastname;
      if (data.phone !== undefined) updateData.phone = data.phone;
      if (data.secondaryPhone !== undefined)
        updateData.secondaryPhone = data.secondaryPhone;
      // Allow empty string for address (to clear it)
      if (data.address !== undefined)
        updateData.address = data.address === "" ? null : data.address;
      if (data.dob !== undefined) updateData.dob = new Date(data.dob);
      if (data.gender !== undefined) updateData.gender = data.gender;
      if (data.enableFaceIdCheck !== undefined)
        updateData.enableFaceIdCheck = data.enableFaceIdCheck;
      if (data.enableBiometricCheck !== undefined)
        updateData.enableBiometricCheck = data.enableBiometricCheck;

      if (data.profession !== undefined)
        updateData.profession = data.profession;

      // Update user
      const updatedUser = await AuthRepository.updateUserById(
        userId,
        updateData
      );

      // Get updated user with relations
      const userWithRelations = await AuthRepository.findUserById(userId);

      // Add pending and overdue payments for customers
      if (userWithRelations?.role?.name === RoleName.CUSTOMER) {
        (userWithRelations as any).pendingPayment =
          await UserService.userPendingPayment(userId);
        (userWithRelations as any).overduePayment =
          await UserService.userOverduePayment(userId);
      }

      return await mapUserResponse({
        ...userWithRelations,
        role: userWithRelations?.role?.name || null,
      });
    } catch (error: any) {
      console.error("Update profile error:", error);

      if (error instanceof Error) {
        throw new Error(error.message);
      }
      throw new Error("An error occurred while updating profile");
    }
  }
}
