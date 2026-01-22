import { Router } from "express";
import { authRoutes } from "../modules/auth";
import { userRoutes } from "../modules/user";
import { roleRoutes } from "../modules/role";
import { branchRoutes } from "../modules/branch";
import { categoryRoutes } from "../modules/category";
import { statisticsRoutes } from "../modules/statistics";
import { deviceRoutes } from "../modules/device";
import { fileUploadRoutes } from "../modules/fileUpload";
import { financingRoutes } from "../modules/financing";
import { financingCategoryRoutes } from "../modules/financingCategory";
import { inventoryRoutes } from "../modules/inventory";
import { notificationRoutes } from "../modules/notification";
import { paymentRoutes } from "../modules/payment";
import { paymentMethodRoutes } from "../modules/paymentMethod";
import { paymentOwnerDataRoutes } from "../modules/paymentOwnerData";
import { paymentOwnerFieldRoutes } from "../modules/paymentOwnerField";
import { paymentReferenceRoutes } from "../modules/paymentReference";
import { purchaseRoutes } from "../modules/purchase";
import { registeredDeviceRoutes } from "../modules/registeredDevice";
import { storeRoutes } from "../modules/store";
import { subCategoryRoutes } from "../modules/subCategory";
import { tenantRoutes } from "../modules/tenant";
import { tenantConfigRoutes } from "../modules/tenantConfig";
import { termsAndConditionsRoutes } from "../modules/termsAndConditions";
import { uploadRoutes } from "../modules/upload";
import { userDeviceRoutes } from "../modules/userDevice";
import { verificationRoutes } from "../modules/verification";
import { exchangeRateRoutes } from "../modules/exchangeRate";
import { brandRoutes } from "../modules/brand";
import { productRoutes } from "../modules/product";
import { otpRoutes } from "../modules/otp";
import { kycRoutes } from "../modules/kyc";
import { creditRoutes } from "../modules/credit";
import { planGroupRoutes } from "../modules/planGroup";
import { pointsRoutes } from "../modules/points";
import { megasoftRoutes } from "../modules/megasoft";
import { codeGeneratorRoutes } from "../modules/codeGenerator";

const router = Router();

// === 🔹 Authentication Routes ===
router.use("/auth", authRoutes);

// === 🔹 User Management Routes ===
router.use("/users", userRoutes);

// === 🔹 Role Management Routes ===
router.use("/roles", roleRoutes);

// === 🔹 Branch Routes ===
router.use("/branches", branchRoutes);

// === 🔹 Category Routes ===
router.use("/categories", categoryRoutes);

// === 🔹 Statistics Routes ===
router.use("/statistics", statisticsRoutes);

// === 🔹 Device Routes ===
router.use("/devices", deviceRoutes);

// === 🔹 File Upload Routes ===
router.use("/file-uploads", fileUploadRoutes);

// === 🔹 Financing Routes ===
router.use("/financing", financingRoutes);

// === 🔹 Financing Category Routes ===
router.use("/financing-categories", financingCategoryRoutes);

// === 🔹 Plan Group Routes ===
router.use("/plan-groups", planGroupRoutes);

// === 🔹 Inventory Routes ===
router.use("/inventory", inventoryRoutes);

// === 🔹 Notification Routes ===
router.use("/notifications", notificationRoutes);

// === 🔹 Payment Routes ===
router.use("/payments", paymentRoutes);

// === 🔹 Payment Method Routes ===
router.use("/payment-methods", paymentMethodRoutes);

// === 🔹 Payment Owner Data Routes ===
router.use("/payment-owner-data", paymentOwnerDataRoutes);

// === 🔹 Payment Owner Field Routes ===
router.use("/payment-owner-fields", paymentOwnerFieldRoutes);

// === 🔹 Payment Reference Routes ===
router.use("/payment-references", paymentReferenceRoutes);

// === 🔹 Purchase Routes ===
router.use("/purchases", purchaseRoutes);

// === 🔹 Registered Device Routes ===
router.use("/registered-devices", registeredDeviceRoutes);

// === 🔹 Store Routes ===
router.use("/stores", storeRoutes);

// === 🔹 Sub Category Routes ===
router.use("/sub-categories", subCategoryRoutes);

// === 🔹 Tenant Routes ===
router.use("/tenants", tenantRoutes);

// === 🔹 Tenant Config Routes ===
router.use("/tenant-configs", tenantConfigRoutes);

// === 🔹 Terms and Conditions Routes ===
router.use("/terms-and-conditions", termsAndConditionsRoutes);

// === 🔹 Upload Routes ===
router.use("/uploads", uploadRoutes);

// === 🔹 User Device Routes ===
router.use("/user-devices", userDeviceRoutes);

// === 🔹 Verification Routes ===
router.use("/verification", verificationRoutes);

// === 🔹 Exchange Rate Routes ===
router.use("/exchange-rates", exchangeRateRoutes);

// === 🔹 Brand Routes ===
router.use("/brands", brandRoutes);

// === 🔹 Product Routes ===
router.use("/products", productRoutes);

// === 🔹 OTP Routes ===
router.use("/otp", otpRoutes);

// === 🔹 KYC Routes ===
router.use("/kyc", kycRoutes);

// === 🔹 Credit Routes ===
router.use("/credit", creditRoutes);

// === 🔹 Points Routes ===
router.use("/points", pointsRoutes);

// === 🔹 MegaSoft Payment Routes ===
router.use("/megasoft", megasoftRoutes);

// === 🔹 Code Generator Routes ===
router.use("/code-generator", codeGeneratorRoutes);

export default router;
