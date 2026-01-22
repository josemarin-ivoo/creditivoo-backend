import { Request, Response } from "express";
import { UserService } from "./user.service";
import { RoleName } from "@prisma/client";
import { VerificationService } from "../verification/verification.service";
import { S3ProfileService } from "@lib/services/s3-profile.service";
import { UserRepository } from "./user.repository";

export class UserController {
  public static async getUsers(req: Request, res: Response): Promise<void> {
    try {
      const roleParam = req.query.role;
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 10;
      const startDate = req.query.startDate as string | undefined;
      const endDate = req.query.endDate as string | undefined;
      const userId = req.query.userId as string | undefined;
      const userName = req.query.name as string | undefined;
      const document = req.query.document as string | undefined;
      const email = req.query.email as string | undefined;
      const isPlusUser = req.query.isPlusUser as string | undefined;

      if (!roleParam) {
        res.status(400).json({ message: "Role is required" });
        return;
      }

      if (
        roleParam &&
        !Object.values(RoleName).includes(roleParam as RoleName)
      ) {
        res.status(400).json({ message: "Invalid role" });
        return;
      }

      console.log("roleParam", roleParam);
      const role = roleParam as RoleName;
      const users = await UserService.getAllUsers(
        role,
        page,
        limit,
        startDate,
        endDate,
        userId,
        userName,
        document,
        email,
        isPlusUser
      );
      res.json(users);
    } catch (error: any) {
      console.log("Error en getUsers", error);
      res
        .status(500)
        .json({ message: "An error occurred while retrieving the users" });
    }
  }
  //
  public static async createUser(req: Request, res: Response): Promise<void> {
    try {
      const newUser = await UserService.createUser(req.body);
      res.status(201).json(newUser);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  }

  public static async createAdminUser(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const newUser = await UserService.createAdminUser(req.body);
      res.status(201).json(newUser);
    } catch (error: any) {
      console.log(error);
      res.status(400).json({ message: error.message });
    }
  }

  public static async deleteUserAndRelatedData(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const isDeleted = await UserService.deleteUserAndRelatedData(
        Number(req.params.id)
      );
      if (isDeleted) {
        res.status(204).send();
      } else {
        res.status(404).json({ message: "User not found" });
      }
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  }

  public static async softDeleteUser(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const isDeleted = await UserService.softDeleteUser(Number(req.params.id));
      if (isDeleted) {
        res.status(204).send();
      } else {
        res.status(404).json({ message: "User not found" });
      }
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  }

  public static async getUserByEmail(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const user = await UserService.getUserByEmail(req.params.email);
      if (user) {
        res.json(user);
      }
    } catch (error: any) {
      res.status(404).json({ message: error.message });
    }
  }

  public static async getUserById(req: Request, res: Response): Promise<void> {
    const user = await UserService.getUserById(Number(req.params.id));
    if (user) {
      res.json(user);
    } else {
      res.status(404).json({ message: "User not found" });
    }
  }

  public static async updateAdminUser(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { id } = req.params;
      const updatedData = req.body;
      const updatedUser = await UserService.updateAdminUser(
        Number(id),
        updatedData
      );
      res.status(200).json(updatedUser);
    } catch (error: any) {
      console.log(error);
      res.status(400).json({ message: error.message });
    }
  }

  public static async updateUserIsFirstLogin(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const updatedUser = await UserService.updateUserIsFirstLogin(
        Number(req.params.id)
      );
      res.status(200).json(updatedUser);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  }

  public static async updateFcmToken(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const userId = (req as any).user?.id;
      if (!userId) {
        res.status(401).json({ message: "User not authenticated" });
        return;
      }

      const { fcmToken, platform, deviceId, appVersion, registeredDeviceId } =
        req.body;

      if (!fcmToken || typeof fcmToken !== "string") {
        res.status(400).json({
          message: "fcmToken is required and must be a string",
        });
        return;
      }

      // Get tenantId and branchId from request (set by middleware if available)
      const tenantId = (req as any).tenantId || (req as any).user?.tenantId;
      const branchId = (req as any).branchId;

      const updatedUser = await UserService.updateFcmToken(userId, fcmToken, {
        platform,
        deviceId,
        appVersion,
        registeredDeviceId,
        tenantId,
        branchId,
      });

      res.status(200).json({
        message: "FCM token registered/updated successfully",
        user: updatedUser,
      });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  }

  public static async deleteFcmToken(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const userId = (req as any).user?.id;
      if (!userId) {
        res.status(401).json({ message: "User not authenticated" });
        return;
      }

      const { fcmToken } = req.body; // Opcional: si se proporciona, solo elimina ese token

      const result = await UserService.deleteFcmToken(userId, fcmToken);
      res.status(200).json(result);
    } catch (error: any) {
      console.error("[UserController] Error deleting FCM token:", error);
      res.status(400).json({ message: error.message });
    }
  }

  public static async deleteUser(req: Request, res: Response): Promise<void> {
    try {
      const user = await UserService.deleteUser(Number(req.params.id));
      res.json({ message: "Usuario eliminado exitosamente", user });
    } catch (error: any) {
      if (error.message.includes("No se puede eliminar")) {
        res.status(400).json({ message: error.message });
      } else {
        res.status(500).json({
          message: "Error interno del servidor al intentar eliminar usuario",
        });
      }
    }
  }

  public static async verifyCustomerNumber(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { phoneNumber, code } = req.body;

      if (!phoneNumber) {
        res.status(400).json({ message: "Phone number is required" });
        return;
      }

      const result = await VerificationService.verifyCustomerNumber(
        phoneNumber,
        code
      );

      if (result.verified) {
        res.status(200).json({
          message: result.message,
          verified: result.verified,
          status: result.status,
        });
      } else if (result.requiresVerification) {
        res.status(200).json({
          message: result.message,
          status: result.status,
          sid: result.sid,
          requiresVerification: result.requiresVerification,
        });
      } else {
        res.status(400).json({
          message: result.message,
          verified: result.verified,
          status: result.status,
        });
      }
    } catch (error: any) {
      console.error("Error in verifyCustomerNumber:", error);
      res.status(500).json({
        message: "Failed to verify customer number",
        error: error.message,
      });
    }
  }

  /**
   * Find client by email - Super Admin only
   * @route GET /api/user/client/email/:email
   */
  public static async findClientByEmail(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { email } = req.params;

      if (!email) {
        res.status(400).json({ message: "Email is required" });
        return;
      }

      const result = await UserService.findClientByEmail(email);
      res.status(200).json(result);
    } catch (error: any) {
      console.error("Error in findClientByEmail:", error);
      if (
        error.message === "Client not found" ||
        error.message === "User is not a client (CUSTOMER role)"
      ) {
        res.status(404).json({ message: error.message });
      } else {
        res.status(500).json({
          message: "Failed to find client",
          error: error.message,
        });
      }
    }
  }

  /**
   * Find client by document - Super Admin only
   * @route GET /api/user/client/document/:document
   */
  public static async findClientByDocument(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { document } = req.params;

      if (!document) {
        res.status(400).json({ message: "Document is required" });
        return;
      }

      const result = await UserService.findClientByDocument(document);
      res.status(200).json(result);
    } catch (error: any) {
      console.error("Error in findClientByDocument:", error);
      if (
        error.message === "Client not found" ||
        error.message === "User is not a client (CUSTOMER role)"
      ) {
        res.status(404).json({ message: error.message });
      } else {
        res.status(500).json({
          message: "Failed to find client",
          error: error.message,
        });
      }
    }
  }

  /**
   * Upload profile picture
   * @route POST /api/users/profile-picture
   */
  public static async uploadProfilePicture(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const authenticatedReq = req as any;
      const userId = authenticatedReq.user?.id;

      if (!userId) {
        res.status(401).json({ message: "User not authenticated" });
        return;
      }

      if (!req.file) {
        res.status(400).json({ message: "No file uploaded" });
        return;
      }

      // Users can only upload their own profile picture unless they're admin
      const isAdmin =
        authenticatedReq.user?.role?.name === "SUPER_ADMIN" ||
        authenticatedReq.user?.role?.name === "ADMIN";
      const targetUserId = req.body.userId ? parseInt(req.body.userId) : userId;

      if (!isAdmin && targetUserId !== userId) {
        res.status(403).json({
          message: "You can only upload your own profile picture",
        });
        return;
      }

      console.log(
        `[PROFILE_PICTURE] Starting upload process for user ${targetUserId}`,
        {
          fileReceived: !!req.file,
          fileSize: req.file?.size,
          fileMimetype: req.file?.mimetype,
        }
      );

      // Get current user FIRST to check if there's an old profile picture
      const currentUser = (await UserRepository.getUserById(
        targetUserId
      )) as any;
      console.log(`[PROFILE_PICTURE] Current user:`, {
        id: currentUser?.id,
        hasOldPicture: !!currentUser?.profilePictureS3Key,
        oldS3Key: currentUser?.profilePictureS3Key,
      });

      // Calculate what the new S3 key will be
      const extension =
        req.file.mimetype === "image/jpeg" || req.file.mimetype === "image/jpg"
          ? "jpg"
          : req.file.mimetype === "image/png"
            ? "png"
            : "webp";
      const newS3Key = `profile-pictures/${targetUserId}/profile.${extension}`;

      // Delete old profile picture ONLY if it exists and is different from the new one
      if (
        currentUser?.profilePictureS3Key &&
        currentUser.profilePictureS3Key !== newS3Key
      ) {
        try {
          console.log(
            `[PROFILE_PICTURE] Deleting old profile picture: ${currentUser.profilePictureS3Key} (new will be: ${newS3Key})`
          );
          await S3ProfileService.deleteProfilePicture(
            currentUser.profilePictureS3Key
          );
          console.log(
            `[PROFILE_PICTURE] Old profile picture deleted successfully`
          );
        } catch (deleteError: any) {
          console.warn(
            `[PROFILE_PICTURE] Failed to delete old profile picture:`,
            deleteError.message
          );
          // Don't fail the upload if deletion fails
        }
      } else if (
        currentUser?.profilePictureS3Key &&
        currentUser.profilePictureS3Key === newS3Key
      ) {
        console.log(
          `[PROFILE_PICTURE] New image has same S3 key as old one, will overwrite: ${newS3Key}`
        );
      }

      // Upload to S3 (same pattern as KYC)
      console.log(
        `[PROFILE_PICTURE] Calling S3ProfileService.uploadProfilePicture...`
      );
      const uploadResult = await S3ProfileService.uploadProfilePicture(
        targetUserId,
        req.file
      );
      console.log(`[PROFILE_PICTURE] Upload result received:`, uploadResult);

      // Update database (same pattern as KYC)
      console.log(
        `[PROFILE_PICTURE] Updating database with new profile picture info...`
      );
      await UserRepository.updateUser(targetUserId, {
        profilePictureUrl: uploadResult.url,
        profilePictureS3Key: uploadResult.s3Key,
        profilePictureUpdatedAt: new Date(),
      });
      console.log(`[PROFILE_PICTURE] Database updated successfully`);

      console.log(
        `[PROFILE_PICTURE] Upload completed successfully for user ${targetUserId}`
      );
      res.status(200).json({
        message: "Profile picture uploaded successfully",
        url: uploadResult.url,
        s3Key: uploadResult.s3Key,
      });
    } catch (error: any) {
      console.error("Error uploading profile picture:", error);
      res.status(500).json({
        message: "Failed to upload profile picture",
        error: error.message,
      });
    }
  }

  /**
   * Delete profile picture
   * @route DELETE /api/users/profile-picture
   */
  public static async deleteProfilePicture(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const authenticatedReq = req as any;
      const userId = authenticatedReq.user?.id;

      if (!userId) {
        res.status(401).json({ message: "User not authenticated" });
        return;
      }

      // Users can only delete their own profile picture unless they're admin
      const isAdmin =
        authenticatedReq.user?.role?.name === "SUPER_ADMIN" ||
        authenticatedReq.user?.role?.name === "ADMIN";
      const targetUserId = req.body.userId ? parseInt(req.body.userId) : userId;

      if (!isAdmin && targetUserId !== userId) {
        res.status(403).json({
          message: "You can only delete your own profile picture",
        });
        return;
      }

      await UserService.deleteProfilePicture(targetUserId);

      res.status(200).json({
        message: "Profile picture deleted successfully",
      });
    } catch (error: any) {
      console.error("Error deleting profile picture:", error);
      res.status(500).json({
        message: "Failed to delete profile picture",
        error: error.message,
      });
    }
  }

  /**
   * Check if authenticated user is a Plus user
   * @route GET /api/user/is-plus
   */
  public static async checkIsPlusUser(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const authenticatedReq = req as any;
      const userId = authenticatedReq.user?.id;

      if (!userId) {
        res.status(401).json({ message: "User not authenticated" });
        return;
      }

      const isPlusUser = await UserService.checkIsPlusUser(userId);

      res.status(200).json({
        isPlusUser,
      });
    } catch (error: any) {
      console.error("Error checking isPlusUser:", error);
      res.status(500).json({
        message: "Failed to check Plus user status",
        error: error.message,
      });
    }
  }
}
