import { ShopStatus, type Category, type Offer, type Shop } from '../types/dukaansetu';

export const SANGRUR_CITY = 'Sangrur' as const;

export const SANGRUR_LOCALITIES = [
  'All Sangrur',
  'Sunami Gate',
  'Dhuri Gate',
  'Patiala Gate',
  'Nabha Gate',
  'Kaula Park',
  'Prem Basti',
  'Club Road',
  'Barnala Road',
] as const;

export const WEEKLY_OFF_DAYS = [
  'None',
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export const ADMIN_BOOTSTRAP_EMAIL = 'proton.20080121@gmail.com';

export const IMAGE_ASSETS: Record<string, string> = {
  hero: '/src/assets/images/hero_sangrur_bazaar_1797524578203.jpg',
  clothing: '/src/assets/images/shop_clothing_phulkari_1797524577814.jpg',
  cosmetics: '/src/assets/images/shop_cosmetics_beauty_1797524577344.jpg',
  food: '/src/assets/images/shop_food_sweets_1797524577811.jpg',
  grocery: '/src/assets/images/shop_grocery_kirana_1797524578981.jpg',
  electronics: '/src/assets/images/shop_electronics_appliances_1797524579241.jpg',
};

export function resolveShopImage(imageKey: string): string {
  return IMAGE_ASSETS[imageKey] || IMAGE_ASSETS.clothing;
}

export interface OpenStatusInfo {
  isOpen: boolean;
  label: 'OPEN NOW' | 'CLOSED';
  detail: string;
}

function formatTime12h(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function getShopOpenStatus(shop: Shop, now: Date = new Date()): OpenStatusInfo {
  if (shop.isTemporarilyClosed) {
    return {
      isOpen: false,
      label: 'CLOSED',
      detail: 'Temporarily closed by shopkeeper',
    };
  }

  // Convert current time to Asia/Kolkata (IST) for Sangrur accuracy
  const istParts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const weekday = istParts.find((p) => p.type === 'weekday')?.value ?? '';
  const hourStr = istParts.find((p) => p.type === 'hour')?.value ?? '12';
  const minStr = istParts.find((p) => p.type === 'minute')?.value ?? '00';
  const currentMinutes = (Number(hourStr) % 24) * 60 + Number(minStr);

  if (shop.weeklyOff && shop.weeklyOff !== 'None' && weekday.toLowerCase() === shop.weeklyOff.toLowerCase()) {
    return {
      isOpen: false,
      label: 'CLOSED',
      detail: `Closed today (${shop.weeklyOff} off)`,
    };
  }

  const [oh, om] = shop.openTime.split(':').map(Number);
  const [ch, cm] = shop.closeTime.split(':').map(Number);
  const openMinutes = oh * 60 + om;
  const closeMinutes = ch * 60 + cm;

  const isOpen =
    closeMinutes > openMinutes
      ? currentMinutes >= openMinutes && currentMinutes < closeMinutes
      : currentMinutes >= openMinutes || currentMinutes < closeMinutes;

  if (isOpen) {
    return {
      isOpen: true,
      label: 'OPEN NOW',
      detail: `Closes at ${formatTime12h(shop.closeTime)}`,
    };
  }

  return {
    isOpen: false,
    label: 'CLOSED',
    detail: `Opens at ${formatTime12h(shop.openTime)}`,
  };
}

export function formatPhoneForTel(phone: string): string {
  const digits = phone.replace(/[^0-9+]/g, '');
  if (digits.startsWith('+')) return digits;
  if (digits.length === 10) return `+91${digits}`;
  return `+${digits}`;
}

export function buildWhatsAppUrl(whatsapp: string, shopName: string): string {
  const digits = whatsapp.replace(/[^0-9]/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const message = encodeURIComponent(
    `Sat Sri Akal! I found ${shopName} on DukaanSetu (Sangrur) and wanted to check availability before visiting.`,
  );
  return `https://wa.me/${normalized}?text=${message}`;
}

export const DEFAULT_CATEGORIES: Category[] = [
  {
    id: 'cat-clothing',
    name: 'Clothing',
    slug: 'clothing',
    description: 'Phulkari boutiques, ethnic wear, men’s tailoring & daily fashion.',
    iconKey: 'shirt',
    sortOrder: 1,
    isActive: true,
  },
  {
    id: 'cat-cosmetics',
    name: 'Cosmetics',
    slug: 'cosmetics',
    description: 'Skincare, bridal makeup, bangles, herbal beauty & fragrances.',
    iconKey: 'sparkles',
    sortOrder: 2,
    isActive: true,
  },
  {
    id: 'cat-food',
    name: 'Food',
    slug: 'food',
    description: 'Traditional Punjabi halwais, bakeries, street food & dhabas.',
    iconKey: 'utensils',
    sortOrder: 3,
    isActive: true,
  },
  {
    id: 'cat-grocery',
    name: 'Grocery',
    slug: 'grocery',
    description: 'Kirana stores, basmati grains, dry fruits, spices & dairy.',
    iconKey: 'shopping-basket',
    sortOrder: 4,
    isActive: true,
  },
  {
    id: 'cat-electronics',
    name: 'Electronics',
    slug: 'electronics',
    description: 'Mobile phones, LED TVs, kitchen appliances & repair studios.',
    iconKey: 'smartphone',
    sortOrder: 5,
    isActive: true,
  },
];

export const INITIAL_SANGRUR_SHOPS: Shop[] = [
  {
    id: 'shop-patiala-phulkari',
    ownerId: 'demo_seed_owner',
    name: 'Sardar Ji Phulkari & Suit Emporium',
    categoryId: 'cat-clothing',
    categoryName: 'Clothing',
    city: 'Sangrur',
    locality: 'Sunami Gate',
    address: 'Shop 14, Main Bazaar Road, Near Sunami Gate Chowk, Sangrur',
    phone: '+91 98140 22104',
    whatsapp: '919814022104',
    openTime: '09:30',
    closeTime: '21:00',
    weeklyOff: 'None',
    isTemporarilyClosed: false,
    description: 'Hand-embroidered Patiala Phulkari dupattas, bridal lehengas, and unstitched cotton & silk suits trusted across Sangrur since 1998.',
    highlights: ['Phulkari Dupattas', 'Bridal Suits', 'Cotton Salwar Sets', 'Men Kurtas'],
    imageKey: 'clothing',
    ratingAvg: 4.8,
    ratingCount: 64,
    activeOfferLabel: '20% Off Festive Phulkari',
    status: ShopStatus.APPROVED,
    isFeatured: true,
  },
  {
    id: 'shop-bhatia-halwai',
    ownerId: 'demo_seed_owner',
    name: 'Bhatia Desi Ghee Sweets & Snacks',
    categoryId: 'cat-food',
    categoryName: 'Food',
    city: 'Sangrur',
    locality: 'Dhuri Gate',
    address: 'Opp. Clock Tower Market, Dhuri Gate Road, Sangrur',
    phone: '+91 98761 44510',
    whatsapp: '919876144510',
    openTime: '07:30',
    closeTime: '22:00',
    weeklyOff: 'None',
    isTemporarilyClosed: false,
    description: 'Fresh pure desi ghee jalebi, pinni, pistachio barfi, samosas, and festive gift hampers prepared daily in Sangrur.',
    highlights: ['Desi Ghee Jalebi', 'Atta Pinni', 'Pistachio Barfi', 'Wedding Bhaji Boxes'],
    imageKey: 'food',
    ratingAvg: 4.9,
    ratingCount: 112,
    activeOfferLabel: 'Free 250g Laddoo on 2kg Box',
    status: ShopStatus.APPROVED,
    isFeatured: true,
  },
  {
    id: 'shop-sharma-beauty',
    ownerId: 'demo_seed_owner',
    name: 'Roop Nikhar Cosmetics & Bridal Store',
    categoryId: 'cat-cosmetics',
    categoryName: 'Cosmetics',
    city: 'Sangrur',
    locality: 'Patiala Gate',
    address: 'SCO 8, Ground Floor, Patiala Gate Market, Sangrur',
    phone: '+91 98552 31098',
    whatsapp: '919855231098',
    openTime: '10:00',
    closeTime: '20:30',
    weeklyOff: 'Monday',
    isTemporarilyClosed: false,
    description: 'Authentic skincare serums, bridal chooda & bangles, ayurvedic hair oils, and everyday makeup brands with personalized shade guidance.',
    highlights: ['Bridal Chooda', 'Herbal Skincare', 'Nail & Lip Shades', 'Perfumes'],
    imageKey: 'cosmetics',
    ratingAvg: 4.7,
    ratingCount: 41,
    activeOfferLabel: '15% Off Bridal Kits',
    status: ShopStatus.APPROVED,
    isFeatured: true,
  },
  {
    id: 'shop-kalsi-kirana',
    ownerId: 'demo_seed_owner',
    name: 'Kalsi Provision & Dry Fruit Mart',
    categoryId: 'cat-grocery',
    categoryName: 'Grocery',
    city: 'Sangrur',
    locality: 'Kaula Park',
    address: 'Near Kaula Park Main Gate, Street No. 2, Sangrur',
    phone: '+91 94170 65821',
    whatsapp: '919417065821',
    openTime: '08:00',
    closeTime: '21:30',
    weeklyOff: 'None',
    isTemporarilyClosed: false,
    description: 'Farm-sourced Punjab basmati rice, Kashmiri almonds, whole spices, cold-pressed mustard oil, and monthly ration bundles.',
    highlights: ['Aged Basmati Rice', 'Kashmiri Almonds', 'Whole Spices', 'Desi Ghee'],
    imageKey: 'grocery',
    ratingAvg: 4.6,
    ratingCount: 53,
    activeOfferLabel: 'Combo Savings on Dry Fruits',
    status: ShopStatus.APPROVED,
    isFeatured: false,
  },
  {
    id: 'shop-malwa-electronics',
    ownerId: 'demo_seed_owner',
    name: 'Malwa Digital & Home Appliances',
    categoryId: 'cat-electronics',
    categoryName: 'Electronics',
    city: 'Sangrur',
    locality: 'Club Road',
    address: 'Plot 22, Near Bus Stand Chowk, Club Road, Sangrur',
    phone: '+91 98155 77432',
    whatsapp: '919815577432',
    openTime: '10:00',
    closeTime: '20:30',
    weeklyOff: 'Sunday',
    isTemporarilyClosed: false,
    description: 'Authorized dealer for smartphones, 4K smart TVs, inverter ACs, mixer grinders, and genuine mobile accessories with live demo counters.',
    highlights: ['5G Smartphones', 'Smart LED TVs', 'Kitchen Appliances', 'Phone Accessories'],
    imageKey: 'electronics',
    ratingAvg: 4.7,
    ratingCount: 38,
    activeOfferLabel: 'Zero Down EMI + Free Screen Guard',
    status: ShopStatus.APPROVED,
    isFeatured: true,
  },
  {
    id: 'shop-gill-menswear',
    ownerId: 'demo_seed_owner',
    name: 'Gill Brothers Raymond & Menswear',
    categoryId: 'cat-clothing',
    categoryName: 'Clothing',
    city: 'Sangrur',
    locality: 'Nabha Gate',
    address: '45 Nabha Gate Road, Opposite Civil Hospital Turn, Sangrur',
    phone: '+91 98720 19843',
    whatsapp: '919872019843',
    openTime: '10:00',
    closeTime: '21:00',
    weeklyOff: 'None',
    isTemporarilyClosed: false,
    description: 'Bespoke suiting, wedding sherwanis, formal trousers, and winter woolens with in-house master tailoring.',
    highlights: ['Bespoke Tailoring', 'Wedding Sherwanis', 'Formal Shirts', 'Woolen Blazers'],
    imageKey: 'clothing',
    ratingAvg: 4.5,
    ratingCount: 29,
    activeOfferLabel: 'Complimentary Fitting on Suiting',
    status: ShopStatus.APPROVED,
    isFeatured: false,
  },
  {
    id: 'shop-sangrur-bakers',
    ownerId: 'demo_seed_owner',
    name: 'Golden Harvest Bakehouse & Café',
    categoryId: 'cat-food',
    categoryName: 'Food',
    city: 'Sangrur',
    locality: 'Prem Basti',
    address: 'Gali No. 3, Prem Basti Main Market, Sangrur',
    phone: '+91 99142 50321',
    whatsapp: '919914250321',
    openTime: '09:00',
    closeTime: '22:30',
    weeklyOff: 'None',
    isTemporarilyClosed: false,
    description: 'Fresh eggless celebration cakes, warm sourdough loaves, paneer patties, and cold coffee available for walk-in takeaway.',
    highlights: ['Eggless Custom Cakes', 'Fresh Patties', 'Artisan Breads', 'Dry Cake Loaves'],
    imageKey: 'food',
    ratingAvg: 4.8,
    ratingCount: 47,
    activeOfferLabel: 'Buy 2 Pastries Get 1 Free',
    status: ShopStatus.APPROVED,
    isFeatured: false,
  },
  {
    id: 'shop-verma-mobiles',
    ownerId: 'demo_seed_owner',
    name: 'Verma Telecom & Repair Hub',
    categoryId: 'cat-electronics',
    categoryName: 'Electronics',
    city: 'Sangrur',
    locality: 'Barnala Road',
    address: 'Shop 5, Guru Nanak Market, Barnala Road, Sangrur',
    phone: '+91 98148 88912',
    whatsapp: '919814888912',
    openTime: '09:30',
    closeTime: '20:30',
    weeklyOff: 'Sunday',
    isTemporarilyClosed: false,
    description: 'Same-day smartphone screen & battery service, earbuds, chargers, and pre-checked certified phones.',
    highlights: ['Same-Day Screen Repair', 'Original Chargers', 'Smartwatches', 'Bluetooth Audio'],
    imageKey: 'electronics',
    ratingAvg: 4.4,
    ratingCount: 24,
    activeOfferLabel: '',
    status: ShopStatus.APPROVED,
    isFeatured: false,
  },
];

export const INITIAL_SANGRUR_OFFERS: Offer[] = [
  {
    id: 'offer-phulkari-fest',
    shopId: 'shop-patiala-phulkari',
    shopName: 'Sardar Ji Phulkari & Suit Emporium',
    ownerId: 'demo_seed_owner',
    categoryName: 'Clothing',
    locality: 'Sunami Gate',
    title: 'Flat 20% Off Handcrafted Phulkari & Bridal Suits',
    badgeLabel: '20% OFF',
    description: 'Valid on all Patiala handwork dupattas and unstitched cotton-silk festive suit sets for walk-in shoppers.',
    validUntil: '2026-12-31',
    isFeatured: true,
    isActive: true,
  },
  {
    id: 'offer-bhatia-sweets',
    shopId: 'shop-bhatia-halwai',
    shopName: 'Bhatia Desi Ghee Sweets & Snacks',
    ownerId: 'demo_seed_owner',
    categoryName: 'Food',
    locality: 'Dhuri Gate',
    title: 'Complimentary 250g Besan Laddoo on 2kg Sweet Box',
    badgeLabel: 'FREE GIFT',
    description: 'Freshly prepared pure desi ghee assortment boxes packed to order at Dhuri Gate Chowk.',
    validUntil: '2026-12-31',
    isFeatured: true,
    isActive: true,
  },
  {
    id: 'offer-malwa-emi',
    shopId: 'shop-malwa-electronics',
    shopName: 'Malwa Digital & Home Appliances',
    ownerId: 'demo_seed_owner',
    categoryName: 'Electronics',
    locality: 'Club Road',
    title: 'Free Tempered Glass & Case on Every 5G Smartphone',
    badgeLabel: 'IN-STORE DEAL',
    description: 'Visit our Club Road showroom for live phone comparisons and instant accessory bundle.',
    validUntil: '2026-12-31',
    isFeatured: true,
    isActive: true,
  },
  {
    id: 'offer-roop-bridal',
    shopId: 'shop-sharma-beauty',
    shopName: 'Roop Nikhar Cosmetics & Bridal Store',
    ownerId: 'demo_seed_owner',
    categoryName: 'Cosmetics',
    locality: 'Patiala Gate',
    title: '15% Off Complete Bridal Chooda & Skincare Hamper',
    badgeLabel: '15% OFF',
    description: 'Curated bridal essentials with personalized shade matching at Patiala Gate Market.',
    validUntil: '2026-12-31',
    isFeatured: true,
    isActive: true,
  },
  {
    id: 'offer-kalsi-dryfruits',
    shopId: 'shop-kalsi-kirana',
    shopName: 'Kalsi Provision & Dry Fruit Mart',
    ownerId: 'demo_seed_owner',
    categoryName: 'Grocery',
    locality: 'Kaula Park',
    title: 'Winter Dry Fruit Value Pack — Save ₹180 per Kg',
    badgeLabel: 'SAVE ₹180',
    description: 'Fresh batch Kashmiri almonds, walnuts, and whole cashews packed in-store.',
    validUntil: '2026-12-31',
    isFeatured: false,
    isActive: true,
  },
];
