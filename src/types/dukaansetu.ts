export enum UserRole {
  CUSTOMER = 'customer',
  SHOPKEEPER = 'shopkeeper',
  ADMIN = 'admin',
}

export enum ShopkeeperStatus {
  NONE = 'none',
  PENDING = 'pending',
  APPROVED = 'approved',
}

export enum ShopStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  SUSPENDED = 'suspended',
}

export enum AppTab {
  HOME = 'home',
  EXPLORE = 'explore',
  OFFERS = 'offers',
  PROFILE = 'profile',
}

// Validation constants synchronized with firebase-blueprint.json & firestore.rules
export const VALIDATION_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  SLUG_PATTERN: /^[a-z0-9-]+$/,
  TIME_PATTERN: /^([01]\d|2[0-3]):[0-5]\d$/,
  CATEGORY_NAME_MAX: 40,
  CATEGORY_DESC_MAX: 160,
  SHOP_NAME_MAX: 80,
  LOCALITY_MAX: 60,
  ADDRESS_MAX: 200,
  PHONE_MAX: 20,
  SHOP_DESC_MAX: 500,
  HIGHLIGHTS_MAX_ITEMS: 10,
  HIGHLIGHT_ITEM_MAX: 50,
  OFFER_LABEL_MAX: 60,
  OFFER_TITLE_MAX: 90,
  OFFER_BADGE_MAX: 32,
  OFFER_DESC_MAX: 280,
  REVIEW_COMMENT_MAX: 400,
  BUSINESS_NAME_MAX: 100,
} as const;

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  iconKey: string;
  sortOrder: number;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Shop {
  id: string;
  ownerId: string;
  name: string;
  categoryId: string;
  categoryName: string;
  city: 'Sangrur';
  locality: string;
  address: string;
  phone: string;
  whatsapp: string;
  openTime: string;
  closeTime: string;
  weeklyOff: string;
  isTemporarilyClosed: boolean;
  description: string;
  highlights: string[];
  imageKey: string;
  ratingAvg: number;
  ratingCount: number;
  activeOfferLabel: string;
  status: ShopStatus;
  isFeatured: boolean;
  lat?: number;
  lng?: number;
  placeId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Offer {
  id: string;
  shopId: string;
  shopName: string;
  ownerId: string;
  categoryName: string;
  locality: string;
  title: string;
  badgeLabel: string;
  description: string;
  validUntil: string;
  isFeatured: boolean;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Review {
  id: string;
  shopId: string;
  authorId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt?: unknown;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  shopkeeperStatus: ShopkeeperStatus;
  businessName: string;
  businessPhone: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedShop {
  shopId: string;
  shopName: string;
  createdAt?: unknown;
}
