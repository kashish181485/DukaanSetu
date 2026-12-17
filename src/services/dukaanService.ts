import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  DEFAULT_CATEGORIES,
  INITIAL_SANGRUR_OFFERS,
  INITIAL_SANGRUR_SHOPS,
} from '../lib/sangrurData';
import {
  ShopkeeperStatus,
  ShopStatus,
  UserRole,
  VALIDATION_LIMITS,
  type Category,
  type Offer,
  type Review,
  type SavedShop,
  type Shop,
  type UserProfile,
} from '../types/dukaansetu';

function sanitizeId(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  return cleaned || `id-${Date.now()}`;
}

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function sanitizeSlug(raw: string): string {
  const slug = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, VALIDATION_LIMITS.CATEGORY_NAME_MAX);
  return slug || `cat-${Date.now()}`;
}

// ============================================================================
// CATEGORIES (Modular & Scalable)
// ============================================================================

export async function fetchActiveCategories(): Promise<Category[]> {
  const path = 'categories';
  try {
    const q = query(
      collection(db, path),
      where('isActive', '==', true),
      limit(30),
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }));
    return items.sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllCategoriesAdmin(): Promise<Category[]> {
  const path = 'categories';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }));
    return items.sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertCategory(input: {
  id?: string;
  name: string;
  description: string;
  iconKey: string;
  sortOrder: number;
  isActive: boolean;
}): Promise<void> {
  const slug = sanitizeSlug(input.name);
  const categoryId = input.id ? sanitizeId(input.id) : sanitizeId(`cat-${slug}`);
  const path = `categories/${categoryId}`;
  try {
    const ref = doc(db, 'categories', categoryId);
    const existingSnap = await getDoc(ref);
    const basePayload = {
      name: clampString(input.name, VALIDATION_LIMITS.CATEGORY_NAME_MAX),
      slug,
      description: clampString(input.description, VALIDATION_LIMITS.CATEGORY_DESC_MAX),
      iconKey: clampString(input.iconKey, 40) || 'store',
      sortOrder: Math.max(0, Math.min(1000, Math.round(input.sortOrder))),
      isActive: Boolean(input.isActive),
      updatedAt: serverTimestamp(),
    };
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        ...basePayload,
        createdAt: existingSnap.data().createdAt,
      });
    } else {
      await setDoc(ref, {
        ...basePayload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ============================================================================
// SHOPS (Sangrur Directory)
// ============================================================================

export async function fetchApprovedShops(): Promise<Shop[]> {
  const path = 'shops';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', ShopStatus.APPROVED),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Shop, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyShops(ownerUid: string): Promise<Shop[]> {
  const path = 'shops';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', ownerUid),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Shop, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllShopsAdmin(): Promise<Shop[]> {
  const path = 'shops';
  try {
    const q = query(collection(db, path), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Shop, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createShop(
  ownerId: string,
  isAdminUser: boolean,
  input: {
    name: string;
    categoryId: string;
    categoryName: string;
    locality: string;
    address: string;
    phone: string;
    whatsapp: string;
    openTime: string;
    closeTime: string;
    weeklyOff: string;
    description: string;
    highlights: string[];
    imageKey: string;
    activeOfferLabel?: string;
    lat?: number;
    lng?: number;
    placeId?: string;
  },
): Promise<string> {
  const shopId = sanitizeId(`shop-${input.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32)}-${Date.now().toString(36)}`);
  const path = `shops/${shopId}`;
  try {
    const sanitizedHighlights = input.highlights
      .map((h) => clampString(h, VALIDATION_LIMITS.HIGHLIGHT_ITEM_MAX))
      .filter(Boolean)
      .slice(0, VALIDATION_LIMITS.HIGHLIGHTS_MAX_ITEMS);

    await setDoc(doc(db, 'shops', shopId), {
      ownerId: sanitizeId(ownerId),
      name: clampString(input.name, VALIDATION_LIMITS.SHOP_NAME_MAX),
      categoryId: sanitizeId(input.categoryId),
      categoryName: clampString(input.categoryName, VALIDATION_LIMITS.CATEGORY_NAME_MAX),
      city: 'Sangrur',
      locality: clampString(input.locality, VALIDATION_LIMITS.LOCALITY_MAX),
      address: clampString(input.address, VALIDATION_LIMITS.ADDRESS_MAX),
      phone: clampString(input.phone, VALIDATION_LIMITS.PHONE_MAX),
      whatsapp: clampString(input.whatsapp, VALIDATION_LIMITS.PHONE_MAX),
      openTime: VALIDATION_LIMITS.TIME_PATTERN.test(input.openTime) ? input.openTime : '09:30',
      closeTime: VALIDATION_LIMITS.TIME_PATTERN.test(input.closeTime) ? input.closeTime : '21:00',
      weeklyOff: clampString(input.weeklyOff || 'None', 20),
      isTemporarilyClosed: false,
      description: clampString(input.description, VALIDATION_LIMITS.SHOP_DESC_MAX),
      highlights: sanitizedHighlights,
      imageKey: clampString(input.imageKey || 'clothing', 64),
      ratingAvg: 0,
      ratingCount: 0,
      activeOfferLabel: clampString(input.activeOfferLabel || '', VALIDATION_LIMITS.OFFER_LABEL_MAX),
      status: isAdminUser ? ShopStatus.APPROVED : ShopStatus.PENDING,
      isFeatured: false,
      lat: typeof input.lat === 'number' && !Number.isNaN(input.lat) ? input.lat : 30.2458,
      lng: typeof input.lng === 'number' && !Number.isNaN(input.lng) ? input.lng : 75.8421,
      placeId: clampString(input.placeId || '', 128),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return shopId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateShopDetails(
  shop: Shop,
  patch: Partial<
    Pick<
      Shop,
      | 'name'
      | 'categoryId'
      | 'categoryName'
      | 'locality'
      | 'address'
      | 'phone'
      | 'whatsapp'
      | 'openTime'
      | 'closeTime'
      | 'weeklyOff'
      | 'isTemporarilyClosed'
      | 'description'
      | 'highlights'
      | 'imageKey'
      | 'activeOfferLabel'
      | 'lat'
      | 'lng'
      | 'placeId'
    >
  >,
): Promise<void> {
  const path = `shops/${shop.id}`;
  try {
    const nextHighlights = (patch.highlights ?? shop.highlights)
      .map((h) => clampString(h, VALIDATION_LIMITS.HIGHLIGHT_ITEM_MAX))
      .filter(Boolean)
      .slice(0, VALIDATION_LIMITS.HIGHLIGHTS_MAX_ITEMS);

    const payload: Record<string, unknown> = {
      name: clampString(patch.name ?? shop.name, VALIDATION_LIMITS.SHOP_NAME_MAX),
      categoryId: sanitizeId(patch.categoryId ?? shop.categoryId),
      categoryName: clampString(patch.categoryName ?? shop.categoryName, VALIDATION_LIMITS.CATEGORY_NAME_MAX),
      locality: clampString(patch.locality ?? shop.locality, VALIDATION_LIMITS.LOCALITY_MAX),
      address: clampString(patch.address ?? shop.address, VALIDATION_LIMITS.ADDRESS_MAX),
      phone: clampString(patch.phone ?? shop.phone, VALIDATION_LIMITS.PHONE_MAX),
      whatsapp: clampString(patch.whatsapp ?? shop.whatsapp, VALIDATION_LIMITS.PHONE_MAX),
      openTime: patch.openTime ?? shop.openTime,
      closeTime: patch.closeTime ?? shop.closeTime,
      weeklyOff: clampString(patch.weeklyOff ?? shop.weeklyOff, 20),
      isTemporarilyClosed: patch.isTemporarilyClosed ?? shop.isTemporarilyClosed,
      description: clampString(patch.description ?? shop.description, VALIDATION_LIMITS.SHOP_DESC_MAX),
      highlights: nextHighlights,
      imageKey: clampString(patch.imageKey ?? shop.imageKey, 64),
      activeOfferLabel: clampString(patch.activeOfferLabel ?? shop.activeOfferLabel, VALIDATION_LIMITS.OFFER_LABEL_MAX),
      updatedAt: serverTimestamp(),
    };

    if (typeof patch.lat === 'number' && !Number.isNaN(patch.lat)) {
      payload.lat = patch.lat;
    }
    if (typeof patch.lng === 'number' && !Number.isNaN(patch.lng)) {
      payload.lng = patch.lng;
    }
    if (typeof patch.placeId === 'string') {
      payload.placeId = clampString(patch.placeId, 128);
    }

    await updateDoc(doc(db, 'shops', shop.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateShopStatus(
  shopId: string,
  updates: { status?: ShopStatus; isFeatured?: boolean },
): Promise<void> {
  const path = `shops/${shopId}`;
  try {
    await updateDoc(doc(db, 'shops', shopId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ============================================================================
// OFFERS
// ============================================================================

export async function fetchActiveOffers(): Promise<Offer[]> {
  const path = 'offers';
  try {
    const q = query(
      collection(db, path),
      where('isActive', '==', true),
      limit(60),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Offer, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyOffers(ownerUid: string): Promise<Offer[]> {
  const path = 'offers';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', ownerUid),
      limit(40),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Offer, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createOffer(
  shop: Shop,
  ownerId: string,
  isAdminUser: boolean,
  input: {
    title: string;
    badgeLabel: string;
    description: string;
    validUntil: string;
    isFeatured?: boolean;
  },
): Promise<string> {
  const offerId = sanitizeId(`offer-${shop.id.slice(0, 20)}-${Date.now().toString(36)}`);
  const path = `offers/${offerId}`;
  try {
    await setDoc(doc(db, 'offers', offerId), {
      shopId: shop.id,
      shopName: clampString(shop.name, VALIDATION_LIMITS.SHOP_NAME_MAX),
      ownerId: sanitizeId(ownerId),
      categoryName: clampString(shop.categoryName, VALIDATION_LIMITS.CATEGORY_NAME_MAX),
      locality: clampString(shop.locality, VALIDATION_LIMITS.LOCALITY_MAX),
      title: clampString(input.title, VALIDATION_LIMITS.OFFER_TITLE_MAX),
      badgeLabel: clampString(input.badgeLabel, VALIDATION_LIMITS.OFFER_BADGE_MAX),
      description: clampString(input.description, VALIDATION_LIMITS.OFFER_DESC_MAX),
      validUntil: clampString(input.validUntil || '2026-12-31', 20),
      isFeatured: isAdminUser ? Boolean(input.isFeatured) : false,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return offerId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateOfferDetails(
  offer: Offer,
  patch: {
    title: string;
    badgeLabel: string;
    description: string;
    validUntil: string;
    isActive: boolean;
  },
): Promise<void> {
  const path = `offers/${offer.id}`;
  try {
    await updateDoc(doc(db, 'offers', offer.id), {
      title: clampString(patch.title, VALIDATION_LIMITS.OFFER_TITLE_MAX),
      badgeLabel: clampString(patch.badgeLabel, VALIDATION_LIMITS.OFFER_BADGE_MAX),
      description: clampString(patch.description, VALIDATION_LIMITS.OFFER_DESC_MAX),
      validUntil: clampString(patch.validUntil || offer.validUntil, 20),
      isActive: Boolean(patch.isActive),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleOfferActive(offer: Offer): Promise<void> {
  const path = `offers/${offer.id}`;
  try {
    await updateDoc(doc(db, 'offers', offer.id), {
      isActive: !offer.isActive,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOffer(offerId: string): Promise<void> {
  const path = `offers/${offerId}`;
  try {
    await deleteDoc(doc(db, 'offers', offerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// REVIEWS (Subcollection under /shops/{shopId}/reviews)
// ============================================================================

export async function fetchShopReviews(shopId: string): Promise<Review[]> {
  const path = `shops/${shopId}/reviews`;
  try {
    const q = query(
      collection(db, 'shops', shopId, 'reviews'),
      where('shopId', '==', shopId),
      limit(30),
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
    return list.sort((a, b) => {
      const ta = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
      const tb = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
      return tb - ta;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitShopReview(
  shop: Shop,
  user: User,
  rating: number,
  comment: string,
): Promise<{ nextAvg: number; nextCount: number }> {
  const reviewId = sanitizeId(`rev-${user.uid.slice(0, 12)}-${Date.now().toString(36)}`);
  const path = `shops/${shop.id}/reviews/${reviewId}`;
  const clampedRating = Math.max(1, Math.min(5, Math.round(rating)));
  const prevCount = shop.ratingCount || 0;
  const prevAvg = shop.ratingAvg || 0;
  const nextCount = prevCount + 1;
  const nextAvg = Number((((prevAvg * prevCount) + clampedRating) / nextCount).toFixed(1));

  try {
    const batch = writeBatch(db);
    const reviewRef = doc(db, 'shops', shop.id, 'reviews', reviewId);
    batch.set(reviewRef, {
      shopId: shop.id,
      authorId: user.uid,
      authorName: clampString(user.displayName || 'Sangrur Shopper', 60),
      rating: clampedRating,
      comment: clampString(comment, VALIDATION_LIMITS.REVIEW_COMMENT_MAX),
      createdAt: serverTimestamp(),
    });

    const shopRef = doc(db, 'shops', shop.id);
    batch.update(shopRef, {
      ratingAvg: nextAvg,
      ratingCount: nextCount,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return { nextAvg, nextCount };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ============================================================================
// USERS, ROLES & SAVED SHOPS
// ============================================================================

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    const isBootstrapAdmin = user.email === ADMIN_BOOTSTRAP_EMAIL && user.emailVerified;

    if (snap.exists()) {
      const data = snap.data() as UserProfile;
      if (isBootstrapAdmin && data.role !== UserRole.ADMIN) {
        await updateDoc(userRef, {
          role: UserRole.ADMIN,
          shopkeeperStatus: ShopkeeperStatus.APPROVED,
          updatedAt: serverTimestamp(),
        });
        return { ...data, role: UserRole.ADMIN, shopkeeperStatus: ShopkeeperStatus.APPROVED };
      }
      return data;
    }

    const newProfile: Omit<UserProfile, 'createdAt' | 'updatedAt'> = {
      uid: user.uid,
      email: clampString(user.email || '', 120),
      displayName: clampString(user.displayName || 'Sangrur User', 80),
      role: isBootstrapAdmin ? UserRole.ADMIN : UserRole.CUSTOMER,
      shopkeeperStatus: isBootstrapAdmin ? ShopkeeperStatus.APPROVED : ShopkeeperStatus.NONE,
      businessName: '',
      businessPhone: '',
    };

    await setDoc(userRef, {
      ...newProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return newProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function requestShopkeeperAccess(
  uid: string,
  businessName: string,
  businessPhone: string,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      businessName: clampString(businessName, VALIDATION_LIMITS.BUSINESS_NAME_MAX),
      businessPhone: clampString(businessPhone, VALIDATION_LIMITS.PHONE_MAX),
      shopkeeperStatus: ShopkeeperStatus.PENDING,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAllUsersAdmin(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateUserRole(
  targetUid: string,
  role: UserRole,
  shopkeeperStatus: ShopkeeperStatus,
): Promise<void> {
  const path = `users/${targetUid}`;
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      role,
      shopkeeperStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchSavedShops(uid: string): Promise<SavedShop[]> {
  const path = `users/${uid}/savedShops`;
  try {
    const q = query(collection(db, 'users', uid, 'savedShops'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SavedShop);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleSavedShop(uid: string, shop: Shop, isCurrentlySaved: boolean): Promise<boolean> {
  const path = `users/${uid}/savedShops/${shop.id}`;
  try {
    const ref = doc(db, 'users', uid, 'savedShops', shop.id);
    if (isCurrentlySaved) {
      await deleteDoc(ref);
      return false;
    }
    await setDoc(ref, {
      shopId: shop.id,
      shopName: clampString(shop.name, VALIDATION_LIMITS.SHOP_NAME_MAX),
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ============================================================================
// ADMIN DEMO SEEDING (Idempotent, explicit user action)
// ============================================================================

export async function ensureDefaultCategories(): Promise<void> {
  const batch = writeBatch(db);
  try {
    for (const cat of DEFAULT_CATEGORIES) {
      batch.set(doc(db, 'categories', cat.id), {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        iconKey: cat.iconKey,
        sortOrder: cat.sortOrder,
        isActive: cat.isActive,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'categories_init');
  }
}

export async function seedSangrurDemoData(adminUid: string): Promise<{ categories: number; shops: number; offers: number }> {
  const batch = writeBatch(db);
  try {
    for (const cat of DEFAULT_CATEGORIES) {
      batch.set(doc(db, 'categories', cat.id), {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        iconKey: cat.iconKey,
        sortOrder: cat.sortOrder,
        isActive: cat.isActive,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const shop of INITIAL_SANGRUR_SHOPS) {
      batch.set(doc(db, 'shops', shop.id), {
        ownerId: adminUid,
        name: shop.name,
        categoryId: shop.categoryId,
        categoryName: shop.categoryName,
        city: 'Sangrur',
        locality: shop.locality,
        address: shop.address,
        phone: shop.phone,
        whatsapp: shop.whatsapp,
        openTime: shop.openTime,
        closeTime: shop.closeTime,
        weeklyOff: shop.weeklyOff,
        isTemporarilyClosed: shop.isTemporarilyClosed,
        description: shop.description,
        highlights: shop.highlights,
        imageKey: shop.imageKey,
        ratingAvg: shop.ratingAvg,
        ratingCount: shop.ratingCount,
        activeOfferLabel: shop.activeOfferLabel,
        status: ShopStatus.APPROVED,
        isFeatured: shop.isFeatured,
        lat: 30.2458,
        lng: 75.8421,
        placeId: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const offer of INITIAL_SANGRUR_OFFERS) {
      batch.set(doc(db, 'offers', offer.id), {
        shopId: offer.shopId,
        shopName: offer.shopName,
        ownerId: adminUid,
        categoryName: offer.categoryName,
        locality: offer.locality,
        title: offer.title,
        badgeLabel: offer.badgeLabel,
        description: offer.description,
        validUntil: offer.validUntil,
        isFeatured: offer.isFeatured,
        isActive: offer.isActive,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return {
      categories: DEFAULT_CATEGORIES.length,
      shops: INITIAL_SANGRUR_SHOPS.length,
      offers: INITIAL_SANGRUR_OFFERS.length,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed_sangrur_demo');
  }
}
