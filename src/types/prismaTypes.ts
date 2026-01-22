import { Prisma } from "@prisma/client";

export enum DeviceRegisteredStatus {
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE",
  LOCKED = "LOCKED",
  UNREGISTERED = "UNREGISTERED",
  DEPROVISIONED_BY_ADMIN = "DEPROVISIONED_BY_ADMIN",
  COMPLETED = "COMPLETED",
}

export enum ScreenName {
  HOME = "HOME",
  TENANTS = "TENANTS",
  ADD_TENANT = "ADD_TENANT",
  LICENSES = "LICENSES",
  ADD_LICENSE = "ADD_LICENSE",
  TENANT_LICENSE = "TENANT_LICENSE",
  ADD_TENANT_LICENSE = "ADD_TENANT_LICENSE",
  BRANDS = "BRANDS",
  ADD_BRAND = "ADD_BRAND",
  DEVICES = "DEVICES",
  ADD_DEVICE = "ADD_DEVICE",
  INVENTORY = "INVENTORY",
  ADD_INVENTORY = "ADD_INVENTORY",
  PURCHASE = "PURCHASE",
  ADD_PURCHASE = "ADD_PURCHASE",
  PAYMENT_METHODS = "PAYMENT_METHODS",
  ADD_PAYMENT_METHOD = "ADD_PAYMENT_METHOD",
  PAYMENTS = "PAYMENTS",
  FINANCING = "FINANCING",
  ADD_FINANCING = "ADD_FINANCING",
  EXCHANGE_RATE = "EXCHANGE_RATE",
  CLIENTS = "CLIENTS",
  USERS = "USERS",
  ADD_ADMIN = "ADD_ADMIN",
  ROLES = "ROLES",
  ADD_ROLE = "ADD_ROLE",
  BRANCHES = "BRANCHES",
  ADD_BRANCH = "ADD_BRANCH",
  EDIT_BRANCH = "EDIT_BRANCH",
  CATEGORIES = "CATEGORIES",
  ADD_CATEGORY = "ADD_CATEGORY",
  EDIT_CATEGORY = "EDIT_CATEGORY",
  TERMS_AND_CONDITIONS = "TERMS_AND_CONDITIONS",
  ADD_TERMS_AND_CONDITIONS = "ADD_TERMS_AND_CONDITIONS",
  EDIT_TERMS_AND_CONDITIONS = "EDIT_TERMS_AND_CONDITIONS",
  REGISTERED_DEVICES = "REGISTERED_DEVICES",
  ADD_REGISTERED_DEVICE = "ADD_REGISTERED_DEVICE",
  EDIT_REGISTERED_DEVICE = "EDIT_REGISTERED_DEVICE",
  PRODUCTS = "PRODUCTS",
  ADD_PRODUCT = "ADD_PRODUCT",
  EDIT_PRODUCT = "EDIT_PRODUCT",
  SUB_CATEGORIES = "SUB_CATEGORIES",
  ADD_SUB_CATEGORY = "ADD_SUB_CATEGORY",
  EDIT_SUB_CATEGORY = "EDIT_SUB_CATEGORY",
  STORES = "STORES",
  PURCHASE_SIMULATION = "PURCHASE_SIMULATION",
}

export enum InventoryStatus {
  IN_STOCK = "IN_STOCK",
  SOLD = "SOLD",
  RESERVED = "RESERVED",
  MAINTENANCE = "MAINTENANCE",
}

export enum Status {
  AVAILABLE = "AVAILABLE",
  NOT_AVAILABLE = "NOT_AVAILABLE",
  PENDING = "PENDING",
}

export enum RoleName {
  SUPER_ADMIN = "SUPER_ADMIN",
  ADMIN = "ADMIN",
  SALES = "SALES",
  CUSTOMER = "CUSTOMER",
}

export enum DeviceStatus {
  AVAILABLE = "AVAILABLE",
  DISCONTINUED = "DISCONTINUED",
}

export enum PurchaseStatus {
  PENDING = "PENDING",
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED",
}

export enum PaymentMethod {
  NOT_SELECTED = "NOT_SELECTED",
  MOBILE_PAYMENT = "MOBILE_PAYMENT",
  BANK_TRANSFER = "BANK_TRANSFER",
  CASH = "CASH",
}

export enum PaymentStatus {
  PENDING = "PENDING",
  COMPLETED = "COMPLETED",
  FAILED = "FAILED",
  SCHEDULED = "SCHEDULED",
  PENDING_CONFIRMATION = "PENDING_CONFIRMATION",
  PASS_DUE = "PASS_DUE",
}

export enum MobilePaymentStatus {
  FAILED = "FAILED",
  PENDING = "PENDING",
  COMPLETED = "COMPLETED",
}

export enum PaymentMethodType {
  CASH = "CASH",
  MOBILE = "MOBILE",
  BANK = "BANK",
  CUSTOM_FIELD = "CUSTOM_FIELD",
}

export enum TransactionType {
  CREDIT = "CREDIT",
  DEBIT = "DEBIT",
}

export enum Currency {
  USD = "USD",
  VES = "VES",
  EUR = "EUR",
}

export enum RateSource {
  BCV = "BCV",
  MONITOR = "MONITOR",
}

export enum LicenseStatus {
  ACTIVE = "ACTIVE",
  CONSUMED = "CONSUMED",
  EXPIRED = "EXPIRED",
  CANCELLED = "CANCELLED",
}

export enum LicenseType {
  BASIC = "BASIC",
  PRO = "PRO",
  ENTERPRISE = "ENTERPRISE",
}

export enum UploadResourceType {
  PRODUCT = "PRODUCT",
  CATEGORY = "CATEGORY",
  BRAND = "BRAND",
  SUB_CATEGORY = "SUB_CATEGORY",
  USER = "USER",
  USER_DOCUMENT = "USER_DOCUMENT",
}

export enum ProductType {
  DEVICE = "DEVICE",
  PRODUCT = "PRODUCT",
  DEVICE_AND_PRODUCT = "DEVICE_AND_PRODUCT",
}

export type Tenant = {
  id: number;
  name: string;
  description: string;
  allowedDevices: number;
  inUseDevices: number;
  rif: string;
  address: string;
  contact1Name: string;
  contact1Number: string;
  contact1Role: string;
  contact2Name: string;
  contact2Number: string;
  contact2Role: string;
  has_multi_branches: boolean;
  isDeleted: boolean;
  isWhiteLabel: boolean;
  mainColor: string;
  secondaryColor: string;
  thirdColor: string;
  activeMenuItemBgColor: string;
  activeMenuItemTextColor: string;
  activeMenuItemIconColor: string;
  activeMenuItemIconBgColor: string;
  buttonColor: string;
  buttonTextColor: string;
  buttonHoverColor: string;
  subdomain: string;
  logoUrl: string;
  faviconUrl: string;
  authPageImageUrl: string;
  lockedDeviceTitle: string;
  lockedDeviceText: string;
  lockedDeviceButtonText: string;
  lockedDeviceContactNumber: string;
  lockedDeviceImageUrl: string;
  apkUrl: string;
  apkVersion: string;
  apkChecksum: string;
  productType: ProductType;
  keepSameEnroll: boolean;
  storedEnrollData: any;
  createdAt: Date;
  updatedAt: Date;
  allowDownloadApk: boolean;
  imagesKey: string;
  users: User[];
  brands: Brand[];
  termsAndConditions: TermsAndConditions[];
  devices: Device[];
  purchases: Purchase[];
  exchangeRates: ExchangeRate[];
  payments: Payment[];
  transactions: Transaction[];
  storeBankInfo: StoreBankInfo[];
  banks: Bank[];
  uploads: Upload[];
  financingTypes: FinancingType[];
  mobilePayments: MobilePayment[];
  inventory: Inventory[];
  LicenseAssignment: LicenseAssignment[];
  paymentMethods: PaymentMethodTenant[];
  paymentReferences: PaymentReference[];
  paymentOwnerFields: PaymentOwnerField[];
  paymentOwnerData: PaymentOwnerData[];
  customRoles: CustomRole[];
  branches: Branch[];
  categories: Category[];
  files: FileUpload[];
  registeredDevices: RegisteredDevice[];
  deviceLocationAccess: RegisteredDeviceLocationAccess[];
  products: Product[];
  productUnits: ProductUnits[];
  ProductDeviceImport: ProductDeviceImport[];
  subCategories: SubCategory[];
  licensePools: LicensePool[];
  stores: Store[];
  partialPayments: PartialPayment[];
  tenantConfig: TenantConfig;
  bankIntegrationData: BankIntegrationData;
};

export type TenantConfig = {
  id: number;
  tenantId: number;
  tenant: Tenant;
  canSale: boolean;
  onlyLicences: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export type BankIntegrationData = {
  id: number;
  tenantId: number;
  tenant: Tenant;
  bankToken: string;
  bankTokenUri: string;
  createdAt: Date;
  updatedAt: Date;
};

export type Branch = {
  id: number;
  name: string;
  description: string;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
  tenantId: number;
  tenant: Tenant;
  users: User[];
  brands: Brand[];
  devices: Device[];
  products: Product[];
  productUnits: ProductUnits[];
  purchases: Purchase[];
  payments: Payment[];
  inventory: Inventory[];
  categories: Category[];
  subCategories: SubCategory[];
  customRoles: CustomRole[];
  registeredDevices: RegisteredDevice[];
  financingTypes: FinancingType[];
  paymentMethods: PaymentMethodTenant[];
  paymentReferences: PaymentReference[];
  paymentOwnerFields: PaymentOwnerField[];
  LicenseAssignment: LicenseAssignment[];
  mobilePayments: MobilePayment[];
  productDeviceImports: ProductDeviceImport[];
  paymentOwnerData: PaymentOwnerData[];
  files: FileUpload[];
  termsAndConditions: TermsAndConditions[];
  banks: Bank[];
  storeBankInfo: StoreBankInfo[];
  exchangeRates: ExchangeRate[];
  transactions: Transaction[];
  uploads: Upload[];
  licensePools: LicensePool[];
};

export type LicensePool = {
  id: number;
  type: LicenseType;
  description: string;
  unitPrice: any;
  quantity: number;
  expiresAt: Date;
  tenantId: number;
  tenant: Tenant;
  createdAt: Date;
  updatedAt: Date;
  licenseAssignments: LicenseAssignment[];
  branchId: number;
  branch: Branch;
};

export type LicenseAssignment = {
  id: number;
  tenantId: number;
  tenant: Tenant;
  purchaseId: number;
  purchase: Purchase;
  type: LicenseType;
  status: LicenseStatus;
  licensePoolId: number;
  licensePool: LicensePool;
  assignedAt: Date;
  activatedAt: Date;
  expiresAt: Date;
  renewedUntil: Date;
  deviceId: number;
  note: string;
  createdAt: Date;
  updatedAt: Date;
  branchId: number;
  branch: Branch;
};

export type User = {
  id: number;
  name: string;
  lastname: string;
  email: string;
  phone: string;
  secondaryPhone: string;
  isPhoneVerified: boolean;
  isSecondaryPhoneVerified: boolean;
  phoneVerifiedAt: Date;
  secondaryPhoneVerifiedAt: Date;
  address: string;
  hasWhatsApp: boolean;
  password: string;
  contractNumber: string;
  username: string;
  dob: Date;
  document: string;
  isFirstLogin: boolean;
  roleId: number;
  isDeleted: boolean;
  imageUrl: string;
  imagePath: string;
  documentImgUrl: string;
  documentImgPath: string;
  createdAt: Date;
  updatedAt: Date;
  purchases: Purchase[];
  uploads: Upload[];
  role: Role;
  devices: UserDevice[];
  tenant: Tenant;
  tenantId: number;
  exchangeRates: ExchangeRate[];
  productDeviceImports: ProductDeviceImport[];
  customRoleId: number;
  customRole: CustomRole;
  payments: Payment[];
  updatedPayments: Payment[];
  registeredDevices: RegisteredDevice[];
  locationAccess: RegisteredDeviceLocationAccess[];
  isBranchUser: boolean;
  isBranchManager: boolean;
  branchs: Branch[];
  partialPayments: PartialPayment[];
  registeredDeviceLogs: RegisteredDeviceLog[];
  deviceLogs: DeviceLog[];
  transactions: Transaction[];
};

export type Upload = {
  id: number;
  userId: number;
  filename: string;
  path: string;
  url: string;
  mimetype: string;
  size: number;
  metadata: any;
  resourceType: UploadResourceType;
  resourceId: number;
  uploadedAt: Date;
  updatedAt: Date;
  isPublic: boolean;
  user: User;
  tenant: Tenant;
  tenantId: number;
  branchId: number;
  branch: Branch;
};

export type Brand = {
  id: number;
  name: string;
  description: string;
  isActive: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
  devices: Device[];
  products: Product[];
  tenant: Tenant;
  tenantId: number;
  category: Category[];
  subCategories: SubCategory[];
  branchId: number;
  branch: Branch;
};

export type ProductUnits = {
  id: number;
  productId: number;
  productPriceId: number;
  inventoryId: number;
  isDeleted: boolean;
  tenantId: number;
  metadata: any;
  financingTypeId: number;
  financingType: FinancingType;
  status: InventoryStatus;
  availability: Status;
  createdAt: Date;
  updatedAt: Date;
  product: Product;
  productPrice: ProductPrice;
  tenant: Tenant;
  inventory: Inventory;
  purchase: Purchase;
  branchId: number;
  branch: Branch;
};

export type Device = {
  id: number;
  name: string;
  description: string;
  model_number: string;
  price: any;
  ram: string;
  color: string;
  is_imported: boolean;
  brandId: number;
  categoryId: number;
  status: DeviceStatus;
  uniqueImportId: string;
  secondaryImportId: string;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
  brand: Brand;
  category: Category;
  purchases: Purchase[];
  users: UserDevice[];
  tenant: Tenant;
  tenantId: number;
  devicePrices: DevicePrice[];
  inventory: Inventory[];
  productDeviceImport: ProductDeviceImport;
  productDeviceImportId: number;
  branchId: number;
  branch: Branch;
};

export type RegisteredDevice = {
  id: number;
  tenantId: number;
  tenant: Tenant;
  userId: number;
  user: User;
  metadata: any;
  deviceInfo: any;
  location: any;
  imeiSource: string;
  randomId: string;
  androidId: string;
  brand: string;
  model: string;
  version: string;
  fcmToken: string;
  isDeviceOwner: boolean;
  appVersion: string;
  registrationToken: string;
  token: string;
  imei: string;
  unlockCode: string;
  adminRemoveLockPin: string;
  currentState: string;
  currentDeviceStatus: string;
  frpEnabled: boolean;
  frpEmails: string;
  lastConnectedAt: Date;
  lastHeartbeat: Date;
  status: DeviceRegisteredStatus;
  purchaseId: number;
  purchase: Purchase;
  isDeleted: boolean;
  usedAt: Date;
  createdAt: Date;
  updatedAt: Date;
  branchId: number;
  branch: Branch;
  registeredDeviceLogs: RegisteredDeviceLog[];
  deviceLogs: DeviceLog[];
  lockableRegisteredDevice: LockeableRegisteredDevice[];
  locationAccess: RegisteredDeviceLocationAccess[];
};

export type LockeableRegisteredDevice = {
  id: number;
  registeredDeviceId: number;
  lockDate: Date;
  registeredDevice: RegisteredDevice;
};

export type RegisteredDeviceLocationAccess = {
  id: number;
  registeredDeviceId: number;
  userId: number;
  expiresAt: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  registeredDevice: RegisteredDevice;
  user: User;
  tenantId: number;
  tenant: Tenant;
};

export type DevicePrice = {
  id: number;
  deviceId: number;
  price: any;
  description: string;
  isActive: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
  device: Device;
  purchases: Purchase[];
};

export type FinancingType = {
  id: number;
  name: string;
  paymentCount: number;
  interestRate: any;
  additionalCost: any;
  initialPayment: any;
  isBusinessDays: boolean;
  daysBetweenPayments: number;
  isActive: boolean;
  payAllAtOnce: boolean;
  isCustom: boolean;
  sellerId: number;
  sellerName: string;
  sellerLastName: string;
  initialAmount: any;
  totalAmount: any;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
  purchases: Purchase[];
  tenant: Tenant;
  tenantId: number;
  productUnits: ProductUnits[];
  branchId: number;
  branch: Branch;
};

export type RegisteredDeviceLog = {
  id: number;
  registeredDeviceId: number;
  registeredDevice: RegisteredDevice;
  status: DeviceRegisteredStatus;
  message: string;
  metadata: any;
  userId: number;
  user: User;
  createdAt: Date;
  updatedAt: Date;
};

export type DeviceLog = {
  id: number;
  registeredDeviceId: number;
  registeredDevice: RegisteredDevice;
  status: DeviceRegisteredStatus;
  message: string;
  metadata: any;
  userId: number;
  user: User;
  createdAt: Date;
  updatedAt: Date;
};

export type Role = {
  id: number;
  name: RoleName;
  createdAt: Date;
  updatedAt: Date;
  users: User[];
};

export type CustomRole = {
  id: number;
  name: string;
  description: string;
  tenantId: number;
  tenant: Tenant;
  accessControls: AccessControl[];
  users: User[];
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
  branchId: number;
  branch: Branch;
};

export type AccessControl = {
  id: number;
  screenName: ScreenName;
  actions: string[];
  customRoleId: number;
  customRole: CustomRole;
  createdAt: Date;
  updatedAt: Date;
};

export type Purchase = {
  id: number;
  userId: number;
  sellerId: number;
  sellerName: string;
  sellerLastName: string;
  deviceId: number;
  productId: number;
  financingTypeId: number;
  devicePriceId: number;
  productPriceId: number;
  termsAndConditionsId: number;
  termsAndConditions: TermsAndConditions;
  termsAccepted: boolean;
  termsAcceptedAt: Date;
  imei: string;
  isLocked: boolean;
  totalAmount: any;
  initialPayment: any;
  installmentAmount: any;
  daysBetweenPayments: number;
  status: PurchaseStatus;
  createdAt: Date;
  updatedAt: Date;
  productUnitId: number;
  payments: Payment[];
  device: Device;
  financingType: FinancingType;
  devicePrice: DevicePrice;
  user: User;
  tenant: Tenant;
  tenantId: number;
  licenseAssignments: LicenseAssignment[];
  registeredDevices: RegisteredDevice[];
  product: Product;
  productPrice: ProductPrice;
  productUnit: ProductUnits;
  storeId: number;
  store: Store;
  branchId: number;
  branch: Branch;
  partialPayments: PartialPayment[];
};

export type UserDevice = {
  id: number;
  userId: number;
  deviceId: number;
  uniqueAndroId: string;
  createdAt: Date;
  updatedAt: Date;
  device: Device;
  user: User;
};

export type Payment = {
  id: number;
  purchaseId: number;
  userId: number;
  amount: any;
  penaltyAmount: any;
  paymentDate: Date;
  method: PaymentMethod;
  status: PaymentStatus;
  paidAt: Date;
  createdAt: Date;
  updatedAt: Date;
  updatedById: number;
  updatedByDate: Date;
  user: User;
  updatedBy: User;
  purchase: Purchase;
  tenant: Tenant;
  tenantId: number;
  paymentReference: PaymentReference;
  paymentReferenceId: number;
  mobilePayments: PaymentMobilePayment[];
  PaymentMethodTenant: PaymentMethodTenant;
  paymentMethodTenantId: number;
  branchId: number;
  branch: Branch;
  hasPartialPayments: boolean;
  partialPayments: PartialPayment[];
};

export type PartialPayment = {
  id: number;
  paymentId: number;
  paymentReferenceId: number;
  paymentMethodTenantId: number;
  amount: any;
  isDeleted: boolean;
  userId: number;
  purchaseId: number;
  tenantId: number;
  paymentDate: Date;
  createdAt: Date;
  updatedAt: Date;
  payment: Payment;
  paymentReference: PaymentReference;
  paymentMethodTenant: PaymentMethodTenant;
  user: User;
  purchase: Purchase;
  tenant: Tenant;
};

export type Inventory = {
  id: number;
  deviceId: number;
  productId: number;
  status: InventoryStatus;
  availability: Status;
  quantity: number;
  unitCost: any;
  metadata: any;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
  device: Device;
  tenant: Tenant;
  tenantId: number;
  productUnits: ProductUnits[];
  product: Product;
  is_imported: boolean;
  branchId: number;
  branch: Branch;
};

export type MobilePayment = {
  id: number;
  phone: string;
  bank: string;
  reference: string;
  paymentDate: Date;
  status: MobilePaymentStatus;
  createdAt: Date;
  updatedAt: Date;
  amountInBs: any;
  exchangeRateBs: any;
  payments: PaymentMobilePayment[];
  tenant: Tenant;
  tenantId: number;
  branchId: number;
  branch: Branch;
};

export type PaymentMobilePayment = {
  id: number;
  paymentId: number;
  mobilePaymentId: number;
  payment: Payment;
  mobilePayment: MobilePayment;
};

export type Category = {
  id: number;
  name: string;
  description: string;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
  tenantId: number;
  tenant: Tenant;
  products: Product[];
  brands: Brand[];
  devices: Device[];
  subCategories: SubCategory[];
  imageUrl: string;
  imagePath: string;
  branchId: number;
  branch: Branch;
};

export type SubCategory = {
  id: number;
  name: string;
  description: string;
  htmlText: string;
  metadata: any;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
  tenantId: number;
  tenant: Tenant;
  categories: Category[];
  brands: Brand[];
  imageUrl: string;
  imagePath: string;
  branchId: number;
  branch: Branch;
};

export type Store = {
  id: number;
  name: string;
  description: string;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
  tenantId: number;
  tenant: Tenant;
  purchases: Purchase[];
  paymentReferences: PaymentReference[];
};

export type Product = {
  id: number;
  name: string;
  description: string;
  isActive: boolean;
  isDeleted: boolean;
  haveUnits: boolean;
  is_imported: boolean;
  uniqueImportId: string;
  secondaryImportId: string;
  createdAt: Date;
  updatedAt: Date;
  tenantId: number;
  categoryId: number;
  brandId: number;
  tenant: Tenant;
  category: Category;
  productPrices: ProductPrice[];
  purchases: Purchase[];
  productUnits: ProductUnits[];
  brand: Brand;
  inventory: Inventory[];
  productDeviceImport: ProductDeviceImport;
  productDeviceImportId: number;
  branchId: number;
  branch: Branch;
};

export type ProductDeviceImport = {
  id: number;
  userId: number;
  tenantId: number;
  fileName: string;
  createdAt: Date;
  updatedAt: Date;
  products: Product[];
  devices: Device[];
  user: User;
  tenant: Tenant;
  branchId: number;
  branch: Branch;
};

export type ProductPrice = {
  id: number;
  productId: number;
  price: any;
  description: string;
  isActive: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
  product: Product;
  productUnits: ProductUnits[];
  purchases: Purchase[];
};

export type Transaction = {
  id: number;
  userId: number;
  type: TransactionType;
  amount: any;
  description: string;
  createdAt: Date;
  updatedAt: Date;
  user: User;
  tenant: Tenant;
  tenantId: number;
  branchId: number;
  branch: Branch;
};

export type ExchangeRate = {
  id: number;
  currency: Currency;
  source: RateSource;
  rate: any;
  tenant: Tenant;
  tenantId: number;
  userId: number;
  user: User;
  updatedAt: Date;
  createdAt: Date;
  branchId: number;
  branch: Branch;
};

export type StoreBankInfo = {
  id: number;
  phoneNumber: string;
  rif: string;
  bankId: number;
  bank: Bank;
  tenant: Tenant;
  tenantId: number;
  branchId: number;
  branch: Branch;
};

export type Bank = {
  id: number;
  label: string;
  value: string;
  storeBankInfo: StoreBankInfo;
  tenant: Tenant;
  tenantId: number;
  branchId: number;
  branch: Branch;
};

export type PaymentMethodTenant = {
  id: number;
  name: string;
  description: string;
  reference: string;
  isActive: boolean;
  defaultCurrency: Currency;
  allowSwapCurrency: boolean;
  showRate: boolean;
  createdAt: Date;
  updatedAt: Date;
  type: PaymentMethodType;
  isDefault: boolean;
  isDeleted: boolean;
  showCustomMessage: boolean;
  customMessage: string;
  customMessageColor: string;
  tenant: Tenant;
  tenantId: number;
  payments: Payment[];
  partialPayments: PartialPayment[];
  paymentReferences: PaymentReference[];
  paymentOwnerFields: PaymentOwnerField[];
  paymentOwnerData: PaymentOwnerData[];
  branchId: number;
  branch: Branch;
};

export type PaymentReference = {
  id: number;
  data: string;
  paymentData: any;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  tenant: Tenant;
  tenantId: number;
  storeId: number;
  store: Store;
  paymentMethodTenant: PaymentMethodTenant;
  paymentMethodTenantId: number;
  payments: Payment[];
  partialPayments: PartialPayment[];
  branchId: number;
  branch: Branch;
};

export type PaymentOwnerData = {
  id: number;
  data: string;
  isActive: boolean;
  paymentMethodTenantId: number;
  paymentMethodTenant: PaymentMethodTenant;
  tenantId: number;
  tenant: Tenant;
  createdAt: Date;
  updatedAt: Date;
  branchId: number;
  branch: Branch;
};

export type PaymentOwnerField = {
  id: number;
  name: string;
  hint: string;
  type: string;
  options: any;
  isRequired: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  tenant: Tenant;
  tenantId: number;
  paymentMethodTenant: PaymentMethodTenant;
  paymentMethodTenantId: number;
  branchId: number;
  branch: Branch;
};

export type FileUpload = {
  id: number;
  filename: string;
  originalName: string;
  path: string;
  url: string;
  mimetype: string;
  size: number;
  metadata: any;
  entityType: string;
  entityId: number;
  tenant: Tenant;
  tenantId: number;
  createdAt: Date;
  updatedAt: Date;
  branchId: number;
  branch: Branch;
};

export type PasswordResetToken = {
  id: number;
  email: string;
  token: string;
  expiresAt: Date;
  used: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export type TermsAndConditions = {
  id: number;
  mainTitle: string;
  mainText: string;
  confirmText: string;
  isActive: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
  tenant: Tenant;
  tenantId: number;
  purchases: Purchase[];
  branchId: number;
  branch: Branch;
};

export type AuthUser = Prisma.UserGetPayload<{
  include: { branchs: true };
}>;
