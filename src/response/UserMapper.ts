import { User } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";
import { S3ProfileService } from "@lib/services/s3-profile.service";

export const mapUserResponse = async (user: any) => {
  // Generate presigned URL for profile picture if it exists
  let profilePictureUrl = null;
  if (user.profilePictureS3Key) {
    try {
      profilePictureUrl = await S3ProfileService.getPresignedUrl(
        user.profilePictureS3Key,
        3600 // 1 hour expiration
      );
    } catch (error: any) {
      console.error(
        "Error generating presigned URL for profile picture:",
        error
      );
      // Fallback to stored URL if presigned URL generation fails
      profilePictureUrl = user.profilePictureUrl || null;
    }
  }

  // Extract documentType from document (first character)
  // Example: "V24204167" -> documentType: "V"
  const documentType =
    user.document && user.document.length > 0
      ? user.document.charAt(0).toUpperCase()
      : null;

  // rawDocument is the document without the first letter (only numbers)
  // Example: "V24204167" -> rawDocument: "24204167"
  const rawDocument =
    user.document && user.document.length > 1
      ? user.document.substring(1)
      : user.document || null;

  return {
    id: user.id,
    name: user.name,
    lastname: user.lastname,
    fullname: user.name + " " + user.lastname,
    email: user.email,
    phone: user.phone,
    username: user.username,
    dob: user.dob,
    document: user.document,
    documentType: documentType,
    rawDocument: rawDocument,
    address: user.address || null,
    role: user.role ? user.role.name : null,
    purchasesIds: user.purchases ? user.purchases : null,
    pendingPayment: user.pendingPayment,
    overduePayment: user.overduePayment,
    createdAt: user.createdAt,
    customRoleId: user.customRoleId || null,
    tenantId: user.tenantId || null,
    profession: user.profession || null,
    isFirstLogin: user.isFirstLogin || false,
    gender: user.gender || null,
    enableFaceIdCheck: user.enableFaceIdCheck || false,
    enableBiometricCheck: user.enableBiometricCheck || false,
    // Profile picture (presigned URL)
    profilePictureUrl: profilePictureUrl,
    profilePictureUpdatedAt: user.profilePictureUpdatedAt || null,
    // Credit information
    hasActiveCredit: user.hasActiveCredit || false,
    creditLimit: user.creditLimit ? Number(user.creditLimit) : 0,
    creditUsed: user.creditUsed ? Number(user.creditUsed) : 0,
    creditAvailable: user.creditAvailable ? Number(user.creditAvailable) : 0,
    creditStatus: user.creditStatus || null,
    lastCreditTransactionAt: user.lastCreditTransactionAt || null,
    purchases: user.purchases ? user.purchases : null,
    // purchases status
    hasPurchasePendingInvoice: user.hasPurchasePendingInvoice || false,
    hasPurchaseInProgress: user.hasPurchaseInProgress || false,
    // payment status
    hasPassDuePayments: user.hasPassDuePayments || false,
    outstandingBalance: user.outstandingBalance || 0, // Total outstanding debt (sum of all non-completed payments)
    isPlusUser: user.isPlusUser || false,
  };
};
