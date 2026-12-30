export const DEFAULT_LOGO_URL =
  '/assets/aistudio/file_0000000083ac92119b632c04ebbb3f11_871c4cdd.png';
export const DEFAULT_BANNER_URL =
  '/assets/aistudio/file_000000009f709208a90780ef694d16db_d9c0b68a.png';

export const ADMIN_EMAIL = 'arafatrohmanmiskat555@gmail.com';

export type PanelStatus = 'available' | 'maintenance' | 'updating' | 'unavailable';

export type OrderStatus =
  | 'pending'
  | 'processing'
  | 'completed'
  | 'out_of_stock'
  | 'maintenance'
  | 'updating'
  | 'cancelled';

export type KeyStatus = 'available' | 'sold' | 'revoked';

export type DurationGroup = 'hourly' | 'daily';

export type PaymentAccountType = 'Personal' | 'Merchant' | 'Agent';

export type FundRequestStatus = 'pending' | 'approved' | 'rejected';

export type WalletTxType = 'deposit' | 'purchase' | 'refund' | 'admin_credit' | 'admin_debit';

export type NotificationType = 'order' | 'payment' | 'key' | 'panel' | 'offer' | 'system';

export type AnnouncementType = 'panel' | 'offer' | 'maintenance' | 'info';

export type AppTab = 'home' | 'orders' | 'wallet' | 'keys' | 'account' | 'admin';

export interface StorefrontSettings {
  shopName: string;
  tagline: string;
  logoUrl: string;
  bannerUrl: string;
  noticeBoard: string;
  noticeEnabled: boolean;
  supportLabel?: string;
  supportLink?: string;
  telegramSupportUrl?: string;
  telegramGroupUrl?: string;
  whatsappSupportUrl?: string;
  autoDeliverEnabled?: boolean;
  updatedAt?: unknown;
}

export interface PaymentMethod {
  id: string;
  name: string;
  accountNumber: string;
  accountType: PaymentAccountType;
  instructions: string;
  accentColor?: string;
  isEnabled: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DurationTemplate {
  id: string;
  label: string;
  labelBn?: string;
  group: DurationGroup;
  durationHours: number;
  sortOrder: number;
  isEnabled: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type PlatformTag = 'android' | 'iphone';

export type RootTag = 'root' | 'non-root';

export type SetupOptionType =
  | 'video'
  | 'telegram'
  | 'apk'
  | 'website'
  | 'guide'
  | 'details'
  | 'custom';

export type SetupOptionColor = 'red' | 'purple' | 'blue' | 'sky' | 'emerald' | 'navy';

export interface SetupOption {
  id: string;
  type: SetupOptionType;
  title: string;
  icon: string;
  color: SetupOptionColor;
  url?: string;
  fileName?: string;
  fileSizeBytes?: number;
  storagePath?: string;
  fileData?: string;
  guideText?: string;
  enabled: boolean;
}

export interface ProductExtraLink {
  label: string;
  url: string;
}

export interface ProductDetails {
  usage?: string;
  features?: string;
  howToUse?: string;
  supportedDevices?: string;
  androidVersion?: string;
  iosCompatibility?: string;
  importantInstructions?: string;
  videoUrl?: string;
  screenshots?: string[];
  extraLinks?: ProductExtraLink[];
}

export interface Panel {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  categoryIds?: string[];
  platformTags?: PlatformTag[];
  rootTags?: RootTag[];
  verified?: boolean;
  logoUrl?: string;
  imageUrl?: string;
  description: string;
  setupOptions?: SetupOption[];
  productDetails?: ProductDetails;
  status: PanelStatus;
  statusMessage?: string;
  featured: boolean;
  minPrice: number;
  totalAvailableStock: number;
  totalSoldStock: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PanelPricing {
  id: string;
  panelId: string;
  durationId: string;
  durationLabel: string;
  group: DurationGroup;
  durationHours: number;
  price: number;
  isEnabled: boolean;
  availableStock: number;
  soldStock: number;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface LicenseKeyRecord {
  id: string;
  panelId: string;
  durationId: string;
  keyValue: string;
  status: KeyStatus;
  soldToUid?: string;
  soldToEmail?: string;
  orderId?: string;
  notes?: string;
  createdAt?: unknown;
  soldAt?: unknown;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  photoURL?: string;
  walletBalance: number;
  totalSpent: number;
  ordersCount: number;
  isBlocked: boolean;
  lastDebitOrderId?: string;
  lastDebitAmount?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  userId: string;
  userEmail: string;
  userName: string;
  panelId: string;
  panelName: string;
  panelLogo?: string;
  durationId: string;
  durationLabel: string;
  durationHours: number;
  price: number;
  status: OrderStatus;
  deliveredKeyId?: string;
  deliveredKeyValue?: string;
  recoveryNote?: string;
  refunded: boolean;
  expiryDate?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserKeyRecord {
  id: string;
  userId: string;
  orderId: string;
  orderCode: string;
  panelId: string;
  panelName: string;
  panelLogo?: string;
  durationId: string;
  durationLabel: string;
  durationHours: number;
  licenseKey: string;
  purchasedAt?: unknown;
  expiresAt?: unknown;
  revoked: boolean;
}

export interface FundRequestRecord {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  methodId: string;
  methodName: string;
  amount: number;
  senderNumber: string;
  transactionId: string;
  note?: string;
  status: FundRequestStatus;
  adminNote?: string;
  reviewedBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WalletTransactionRecord {
  id: string;
  userId: string;
  type: WalletTxType;
  amount: number;
  balanceAfter: number;
  referenceId?: string;
  description: string;
  createdAt?: unknown;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  createdAt?: unknown;
}

export interface AnnouncementRecord {
  id: string;
  type: AnnouncementType;
  title: string;
  message: string;
  isActive: boolean;
  createdAt?: unknown;
}

export const PANEL_STATUS_META: Record<
  PanelStatus,
  { label: string; shortLabel: string; colorClass: string; canBuy: boolean }
> = {
  available: {
    label: 'AVAILABLE',
    shortLabel: 'Available',
    colorClass: 'text-emerald-600',
    canBuy: true,
  },
  maintenance: {
    label: 'UNDER MAINTENANCE',
    shortLabel: 'Maintenance',
    colorClass: 'text-amber-600',
    canBuy: false,
  },
  updating: {
    label: 'PANEL UPDATING',
    shortLabel: 'Updating',
    colorClass: 'text-sky-600',
    canBuy: false,
  },
  unavailable: {
    label: 'TEMPORARILY UNAVAILABLE',
    shortLabel: 'Unavailable',
    colorClass: 'text-rose-600',
    canBuy: false,
  },
};

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; colorClass: string; bgClass: string }
> = {
  pending: {
    label: 'Pending',
    colorClass: 'text-amber-700',
    bgClass: 'bg-amber-50 border-amber-200',
  },
  processing: {
    label: 'Processing',
    colorClass: 'text-sky-700',
    bgClass: 'bg-sky-50 border-sky-200',
  },
  completed: {
    label: 'Completed',
    colorClass: 'text-emerald-700',
    bgClass: 'bg-emerald-50 border-emerald-200',
  },
  out_of_stock: {
    label: 'Out of Stock',
    colorClass: 'text-rose-700',
    bgClass: 'bg-rose-50 border-rose-200',
  },
  maintenance: {
    label: 'Maintenance',
    colorClass: 'text-amber-700',
    bgClass: 'bg-amber-50 border-amber-200',
  },
  updating: {
    label: 'Updating',
    colorClass: 'text-sky-700',
    bgClass: 'bg-sky-50 border-sky-200',
  },
  cancelled: {
    label: 'Cancelled',
    colorClass: 'text-slate-600',
    bgClass: 'bg-slate-100 border-slate-200',
  },
};

export const DEFAULT_STOREFRONT_SETTINGS: StorefrontSettings = {
  shopName: 'MISHKAT PANEL SHOP',
  tagline: 'Your Trusted Gaming Partner — Play · Buy · Enjoy',
  logoUrl: DEFAULT_LOGO_URL,
  bannerUrl: DEFAULT_BANNER_URL,
  noticeBoard:
    'আমাদের MISHKAT PANEL SHOP-এ স্বাগতম! bKash, Nagad, Rocket ও Upay-এ নিরাপদ Wallet Top-Up এবং Instant Key Delivery।',
  noticeEnabled: true,
  supportLabel: '24/7 Customer Support',
  supportLink: '',
  telegramSupportUrl: '',
  telegramGroupUrl: '',
  whatsappSupportUrl: '',
  autoDeliverEnabled: true,
};

export const STARTER_CATEGORIES: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>[] = [
  { name: 'Android Panel', slug: 'android-panel', description: 'High-performance panels built for Android devices.', sortOrder: 1, isActive: true },
  { name: 'iPhone Panel', slug: 'iphone-panel', description: 'Optimized panels tailored for iOS / iPhone players.', sortOrder: 2, isActive: true },
  { name: 'Root Panel', slug: 'root-panel', description: 'Advanced panels requiring rooted Android access.', sortOrder: 3, isActive: true },
  { name: 'Non-Root Panel', slug: 'non-root-panel', description: 'Safe plug-and-play panels with no root required.', sortOrder: 4, isActive: true },
  { name: 'Premium Panel', slug: 'premium-panel', description: 'VIP flagship panels with priority updates.', sortOrder: 5, isActive: true },
  { name: 'License Key', slug: 'license-key', description: 'Direct activation license keys for supported tools.', sortOrder: 6, isActive: true },
  { name: 'Digital Services', slug: 'digital-services', description: 'Additional digital gaming tools and packages.', sortOrder: 7, isActive: true },
];

export const STARTER_DURATIONS: Omit<DurationTemplate, 'id' | 'createdAt' | 'updatedAt'>[] = [
  { label: '1 Hour', labelBn: '১ ঘণ্টা', group: 'hourly', durationHours: 1, sortOrder: 1, isEnabled: true },
  { label: '2 Hours', labelBn: '২ ঘণ্টা', group: 'hourly', durationHours: 2, sortOrder: 2, isEnabled: true },
  { label: '3 Hours', labelBn: '৩ ঘণ্টা', group: 'hourly', durationHours: 3, sortOrder: 3, isEnabled: true },
  { label: '6 Hours', labelBn: '৬ ঘণ্টা', group: 'hourly', durationHours: 6, sortOrder: 4, isEnabled: true },
  { label: '12 Hours', labelBn: '১২ ঘণ্টা', group: 'hourly', durationHours: 12, sortOrder: 5, isEnabled: true },
  { label: '24 Hours', labelBn: '২৪ ঘণ্টা', group: 'hourly', durationHours: 24, sortOrder: 6, isEnabled: true },
  { label: '1 Day', labelBn: '১ দিন', group: 'daily', durationHours: 24, sortOrder: 7, isEnabled: true },
  { label: '3 Days', labelBn: '৩ দিন', group: 'daily', durationHours: 72, sortOrder: 8, isEnabled: true },
  { label: '7 Days', labelBn: '৭ দিন', group: 'daily', durationHours: 168, sortOrder: 9, isEnabled: true },
  { label: '15 Days', labelBn: '১৫ দিন', group: 'daily', durationHours: 360, sortOrder: 10, isEnabled: true },
  { label: '30 Days', labelBn: '৩০ দিন', group: 'daily', durationHours: 720, sortOrder: 11, isEnabled: true },
];

export const STARTER_PAYMENT_METHODS: Omit<PaymentMethod, 'id' | 'updatedAt'>[] = [
  {
    name: 'bKash',
    accountNumber: '01XXXXXXXXX',
    accountType: 'Personal',
    instructions: 'Send Money to the bKash number above, then submit your Sender Number and Transaction ID (TrxID) for verification.',
    accentColor: '#E2136E',
    isEnabled: true,
    sortOrder: 1,
  },
  {
    name: 'Nagad',
    accountNumber: '01XXXXXXXXX',
    accountType: 'Personal',
    instructions: 'Send Money to the Nagad number above and enter your exact Sender Number and Transaction ID below.',
    accentColor: '#F6921E',
    isEnabled: true,
    sortOrder: 2,
  },
  {
    name: 'Rocket',
    accountNumber: '01XXXXXXXXX',
    accountType: 'Personal',
    instructions: 'Send Money via Rocket and submit the 10-digit Transaction ID along with your Rocket mobile number.',
    accentColor: '#8C3494',
    isEnabled: true,
    sortOrder: 3,
  },
  {
    name: 'Upay',
    accountNumber: '01XXXXXXXXX',
    accountType: 'Personal',
    instructions: 'Send Money via Upay and provide your Sender Number and Transaction ID to verify wallet credit.',
    accentColor: '#0093D0',
    isEnabled: true,
    sortOrder: 4,
  },
];
