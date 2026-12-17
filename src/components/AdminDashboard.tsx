import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Layers,
  MapPin,
  Pencil,
  Plus,
  Shield,
  Sparkles,
  Store,
  Users,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DEFAULT_CATEGORIES, SANGRUR_LOCALITIES, WEEKLY_OFF_DAYS } from '../lib/sangrurData';
import {
  adminUpdateShopStatus,
  adminUpdateUserRole,
  createShop,
  ensureDefaultCategories,
  fetchAllCategoriesAdmin,
  fetchAllShopsAdmin,
  fetchAllUsersAdmin,
  updateShopDetails,
  upsertCategory,
} from '../services/dukaanService';
import {
  ShopkeeperStatus,
  ShopStatus,
  UserRole,
  VALIDATION_LIMITS,
  type Category,
  type Shop,
  type UserProfile,
} from '../types/dukaansetu';
import { AdminMapPicker, type MapPickedPlace } from './AdminMapPicker';

interface AdminDashboardProps {
  onDataChanged: () => Promise<void>;
}

const ICON_OPTIONS = [
  'shirt',
  'sparkles',
  'utensils',
  'shopping-basket',
  'smartphone',
  'store',
  'wrench',
  'book-open',
  'heart-pulse',
  'gem',
];

const IMAGE_THEMES = [
  { key: 'clothing', label: 'Clothing & Phulkari' },
  { key: 'cosmetics', label: 'Cosmetics & Beauty' },
  { key: 'food', label: 'Food & Sweets' },
  { key: 'grocery', label: 'Grocery & Dry Fruits' },
  { key: 'electronics', label: 'Electronics & Mobiles' },
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onDataChanged }) => {
  const { user } = useAuth();
  const [shops, setShops] = useState<Shop[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [initCatsLoading, setInitCatsLoading] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Admin Map-Based Shop Creator & Editor
  const editorSectionRef = useRef<HTMLElement | null>(null);
  const [showMapCreator, setShowMapCreator] = useState(false);
  const [editingShop, setEditingShop] = useState<Shop | null>(null);
  const [creatingShop, setCreatingShop] = useState(false);
  const [shopName, setShopName] = useState('');
  const [categoryId, setCategoryId] = useState(DEFAULT_CATEGORIES[0].id);
  const [locality, setLocality] = useState<string>(SANGRUR_LOCALITIES[1]);
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [openTime, setOpenTime] = useState('09:30');
  const [closeTime, setCloseTime] = useState('21:00');
  const [weeklyOff, setWeeklyOff] = useState('None');
  const [isTemporarilyClosed, setIsTemporarilyClosed] = useState(false);
  const [description, setDescription] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [imageKey, setImageKey] = useState('clothing');
  const [activeOfferLabel, setActiveOfferLabel] = useState('');
  const [assignedOwnerId, setAssignedOwnerId] = useState('');
  const [lat, setLat] = useState(30.2458);
  const [lng, setLng] = useState(75.8421);
  const [placeId, setPlaceId] = useState('');

  // Modular Category Creator
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catIcon, setCatIcon] = useState('store');
  const [catOrder, setCatOrder] = useState(6);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [s, u, c] = await Promise.all([
        fetchAllShopsAdmin(),
        fetchAllUsersAdmin(),
        fetchAllCategoriesAdmin(),
      ]);
      setShops(s);
      setUsers(u);
      setCategories(c);
      if (s.length === 0) {
        setShowMapCreator(true);
      }
      if (c.length > 0 && !c.some((item) => item.id === categoryId)) {
        setCategoryId(c[0].id);
      }
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to load admin records.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  useEffect(() => {
    if (user && !assignedOwnerId) {
      setAssignedOwnerId(user.uid);
    }
  }, [user, assignedOwnerId]);

  const effectiveCategories = categories.length > 0 ? categories : DEFAULT_CATEGORIES;

  const handleInitBaseCategories = async () => {
    setInitCatsLoading(true);
    setBanner(null);
    try {
      await ensureDefaultCategories();
      setBanner({
        type: 'success',
        text: 'Base Sangrur categories (Clothing, Cosmetics, Food, Grocery, Electronics) are now live in Firestore.',
      });
      await loadAdminData();
      await onDataChanged();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to initialize categories.',
      });
    } finally {
      setInitCatsLoading(false);
    }
  };

  const handlePlacePicked = (picked: MapPickedPlace) => {
    setLat(picked.lat);
    setLng(picked.lng);
    setPlaceId(picked.placeId);
    if (picked.name) setShopName(picked.name.slice(0, VALIDATION_LIMITS.SHOP_NAME_MAX));
    if (picked.address) {
      setAddress(picked.address.slice(0, VALIDATION_LIMITS.ADDRESS_MAX));
      const matchedLoc = SANGRUR_LOCALITIES.find(
        (loc) => loc !== 'All Sangrur' && picked.address.toLowerCase().includes(loc.toLowerCase()),
      );
      if (matchedLoc) setLocality(matchedLoc);
    }
    if (picked.phone) {
      const cleaned = picked.phone.slice(0, VALIDATION_LIMITS.PHONE_MAX);
      setPhone(cleaned);
      const digitsOnly = cleaned.replace(/[^\d]/g, '');
      if (digitsOnly.length >= 10) {
        setWhatsapp(digitsOnly.length === 10 ? `91${digitsOnly}` : digitsOnly);
      }
    }
    if (picked.openTime && VALIDATION_LIMITS.TIME_PATTERN.test(picked.openTime)) {
      setOpenTime(picked.openTime);
    }
    if (picked.closeTime && VALIDATION_LIMITS.TIME_PATTERN.test(picked.closeTime)) {
      setCloseTime(picked.closeTime);
    }
  };

  const handleCoordinatesPicked = (nextLat: number, nextLng: number) => {
    setLat(nextLat);
    setLng(nextLng);
  };

  const resetShopForm = () => {
    setEditingShop(null);
    setShopName('');
    setCategoryId(effectiveCategories[0]?.id || DEFAULT_CATEGORIES[0].id);
    setLocality(SANGRUR_LOCALITIES[1]);
    setAddress('');
    setPhone('');
    setWhatsapp('');
    setOpenTime('09:30');
    setCloseTime('21:00');
    setWeeklyOff('None');
    setIsTemporarilyClosed(false);
    setDescription('');
    setHighlightsText('');
    setImageKey('clothing');
    setActiveOfferLabel('');
    setLat(30.2458);
    setLng(75.8421);
    setPlaceId('');
    if (user) setAssignedOwnerId(user.uid);
  };

  const handleStartEditShop = (shop: Shop) => {
    setEditingShop(shop);
    setShowMapCreator(true);
    setShopName(shop.name);
    setCategoryId(shop.categoryId);
    setLocality(shop.locality);
    setAddress(shop.address);
    setPhone(shop.phone);
    setWhatsapp(shop.whatsapp);
    setOpenTime(shop.openTime);
    setCloseTime(shop.closeTime);
    setWeeklyOff(shop.weeklyOff || 'None');
    setIsTemporarilyClosed(Boolean(shop.isTemporarilyClosed));
    setDescription(shop.description);
    setHighlightsText(shop.highlights.join(', '));
    setImageKey(shop.imageKey || 'clothing');
    setActiveOfferLabel(shop.activeOfferLabel || '');
    setAssignedOwnerId(shop.ownerId);
    setLat(typeof shop.lat === 'number' ? shop.lat : 30.2458);
    setLng(typeof shop.lng === 'number' ? shop.lng : 75.8421);
    setPlaceId(shop.placeId || '');
    setBanner(null);
    window.setTimeout(() => {
      editorSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const handleCreateOrUpdateShopFromMap = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setCreatingShop(true);
    setBanner(null);
    try {
      // Guarantee categories exist in Firestore so rule exists(/categories/$(categoryId)) passes
      if (categories.length === 0) {
        await ensureDefaultCategories();
      }
      const selectedCat =
        effectiveCategories.find((c) => c.id === categoryId) || effectiveCategories[0];
      const highlights = highlightsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, VALIDATION_LIMITS.HIGHLIGHTS_MAX_ITEMS);

      if (editingShop) {
        await updateShopDetails(editingShop, {
          name: shopName,
          categoryId: selectedCat.id,
          categoryName: selectedCat.name,
          locality,
          address,
          phone,
          whatsapp: whatsapp || phone,
          openTime,
          closeTime,
          weeklyOff,
          isTemporarilyClosed,
          description:
            description.trim() ||
            `Verified Sangrur ${selectedCat.name.toLowerCase()} storefront at ${locality}.`,
          highlights,
          imageKey,
          activeOfferLabel,
          lat,
          lng,
          placeId,
        });
        setBanner({
          type: 'success',
          text: `Updated "${shopName}" and synced changes to the live Sangrur directory!`,
        });
      } else {
        await createShop(assignedOwnerId || user.uid, true, {
          name: shopName,
          categoryId: selectedCat.id,
          categoryName: selectedCat.name,
          locality,
          address,
          phone,
          whatsapp: whatsapp || phone,
          openTime,
          closeTime,
          weeklyOff,
          description:
            description.trim() ||
            `Verified Sangrur ${selectedCat.name.toLowerCase()} storefront at ${locality}.`,
          highlights,
          imageKey,
          activeOfferLabel,
          lat,
          lng,
          placeId,
        });
        setBanner({
          type: 'success',
          text: 'Shop pinned from Google Maps and published to the live Sangrur storefront!',
        });
      }

      resetShopForm();
      setShowMapCreator(false);
      await loadAdminData();
      await onDataChanged();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not save shop.',
      });
    } finally {
      setCreatingShop(false);
    }
  };

  const handleShopModeration = async (shopId: string, status: ShopStatus) => {
    try {
      await adminUpdateShopStatus(shopId, { status });
      await loadAdminData();
      await onDataChanged();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update shop.',
      });
    }
  };

  const handleToggleFeatured = async (shop: Shop) => {
    try {
      await adminUpdateShopStatus(shop.id, { isFeatured: !shop.isFeatured });
      await loadAdminData();
      await onDataChanged();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to toggle featured.',
      });
    }
  };

  const handleRoleChange = async (target: UserProfile, role: UserRole) => {
    try {
      const nextShopStatus =
        role === UserRole.SHOPKEEPER || role === UserRole.ADMIN
          ? ShopkeeperStatus.APPROVED
          : ShopkeeperStatus.NONE;
      await adminUpdateUserRole(target.uid, role, nextShopStatus);
      await loadAdminData();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update role.',
      });
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    try {
      await upsertCategory({
        name: catName,
        description: catDesc,
        iconKey: catIcon,
        sortOrder: catOrder,
        isActive: true,
      });
      setCatName('');
      setCatDesc('');
      setCatOrder((prev) => prev + 1);
      setBanner({ type: 'success', text: 'New modular category added to Sangrur marketplace!' });
      await loadAdminData();
      await onDataChanged();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to add category.',
      });
    }
  };

  const handleToggleCategory = async (cat: Category) => {
    try {
      await upsertCategory({
        id: cat.id,
        name: cat.name,
        description: cat.description,
        iconKey: cat.iconKey,
        sortOrder: cat.sortOrder,
        isActive: !cat.isActive,
      });
      await loadAdminData();
      await onDataChanged();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Map Picker CTA */}
      <div className="rounded-2xl bg-stone-900 text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <Shield className="w-4 h-4" />
            Admin Control Center · Sangrur v1
          </div>
          <h2 className="mt-1 font-display text-lg font-bold">
            Add Shops via Google Map &amp; Verify Merchants
          </h2>
          <p className="text-xs text-stone-300 mt-0.5">
            Only shops pinned from this Admin Map or approved by you appear to Sangrur customers.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (showMapCreator) {
              resetShopForm();
              setShowMapCreator(false);
            } else {
              resetShopForm();
              setShowMapCreator(true);
            }
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-amber-500 min-h-[44px] whitespace-nowrap shrink-0"
        >
          <MapPin className="w-4 h-4" />
          {showMapCreator ? 'Close Map Editor' : 'Add Shop from Map'}
        </button>
      </div>

      {banner && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            banner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          {banner.text}
        </div>
      )}

      {/* Admin-Only Google Map Shop Picker / Editor */}
      {showMapCreator && (
        <section
          ref={editorSectionRef}
          className="rounded-2xl bg-white border border-stone-200 p-5 space-y-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-stone-900 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-amber-700" />
                {editingShop
                  ? `Edit Shop Details & Pin: ${editingShop.name}`
                  : 'Pin Sangrur Shop on Google Map (Admin Only)'}
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Search a business on Google Maps or click the map to capture exact location, address, phone, and timings.
              </p>
            </div>
            {editingShop && (
              <button
                type="button"
                onClick={() => {
                  resetShopForm();
                  setShowMapCreator(false);
                }}
                className="text-xs font-semibold text-stone-500 hover:text-stone-900 shrink-0"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <AdminMapPicker
            selectedLat={lat}
            selectedLng={lng}
            onPlacePicked={handlePlacePicked}
            onCoordinatesPicked={handleCoordinatesPicked}
          />

          <form onSubmit={handleCreateOrUpdateShopFromMap} className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-stone-100">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Shop Name *</label>
              <input
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                maxLength={VALIDATION_LIMITS.SHOP_NAME_MAX}
                placeholder="Picked from map or type shop name"
                className="w-full h-11 rounded-xl border border-stone-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-amber-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Category *</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full h-11 rounded-xl border border-stone-300 px-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-600"
              >
                {effectiveCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Sangrur Locality *</label>
              <select
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                className="w-full h-11 rounded-xl border border-stone-300 px-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-600"
              >
                {SANGRUR_LOCALITIES.filter((l) => l !== 'All Sangrur').map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                {editingShop ? 'Assigned Shop Owner' : 'Assign Shop Owner (can edit later)'}
              </label>
              <select
                value={assignedOwnerId}
                disabled={Boolean(editingShop)}
                onChange={(e) => setAssignedOwnerId(e.target.value)}
                className="w-full h-11 rounded-xl border border-stone-300 px-3 text-sm bg-white disabled:bg-stone-100 disabled:text-stone-500 focus:outline-none focus:ring-2 focus:ring-amber-600"
              >
                {user && (
                  <option value={user.uid}>Admin ({user.email})</option>
                )}
                {users
                  .filter((u) => u.uid !== user?.uid)
                  .map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.displayName} ({u.email}) — {u.role}
                    </option>
                  ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-700 mb-1">Full Sangrur Address *</label>
              <input
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                maxLength={VALIDATION_LIMITS.ADDRESS_MAX}
                placeholder="Picked from map or enter full market address"
                className="w-full h-11 rounded-xl border border-stone-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-amber-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Phone Number *</label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                minLength={10}
                maxLength={VALIDATION_LIMITS.PHONE_MAX}
                placeholder="+91 98140 XXXXX"
                className="w-full h-11 rounded-xl border border-stone-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-amber-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">WhatsApp Number *</label>
              <input
                required
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                minLength={10}
                maxLength={VALIDATION_LIMITS.PHONE_MAX}
                placeholder="9198140XXXXX"
                className="w-full h-11 rounded-xl border border-stone-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-amber-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Opens At</label>
                <input
                  type="time"
                  value={openTime}
                  onChange={(e) => setOpenTime(e.target.value)}
                  className="w-full h-11 rounded-xl border border-stone-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Closes At</label>
                <input
                  type="time"
                  value={closeTime}
                  onChange={(e) => setCloseTime(e.target.value)}
                  className="w-full h-11 rounded-xl border border-stone-300 px-3 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Weekly Off</label>
                <select
                  value={weeklyOff}
                  onChange={(e) => setWeeklyOff(e.target.value)}
                  className="w-full h-11 rounded-xl border border-stone-300 px-3 text-sm bg-white"
                >
                  {WEEKLY_OFF_DAYS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Photo Theme</label>
                <select
                  value={imageKey}
                  onChange={(e) => setImageKey(e.target.value)}
                  className="w-full h-11 rounded-xl border border-stone-300 px-3 text-sm bg-white"
                >
                  {IMAGE_THEMES.map((t) => (
                    <option key={t.key} value={t.key}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Products / Highlights (comma-separated)
              </label>
              <input
                value={highlightsText}
                onChange={(e) => setHighlightsText(e.target.value)}
                placeholder="e.g. Cotton Suits, Bridal Wear"
                className="w-full h-11 rounded-xl border border-stone-300 px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Initial Offer Label (optional)
              </label>
              <input
                value={activeOfferLabel}
                onChange={(e) => setActiveOfferLabel(e.target.value)}
                maxLength={VALIDATION_LIMITS.OFFER_LABEL_MAX}
                placeholder="e.g. 15% Off Walk-in"
                className="w-full h-11 rounded-xl border border-stone-300 px-3 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-700 mb-1">Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={VALIDATION_LIMITS.SHOP_DESC_MAX}
                placeholder="Brief details for Sangrur shoppers..."
                className="w-full rounded-xl border border-stone-300 p-3 text-sm"
              />
            </div>

            {editingShop && (
              <div className="sm:col-span-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isTemporarilyClosed}
                    onChange={(e) => setIsTemporarilyClosed(e.target.checked)}
                    className="rounded border-stone-300 text-amber-700 focus:ring-amber-600"
                  />
                  <span>Temporarily mark this shop as CLOSED (overrides schedule)</span>
                </label>
              </div>
            )}

            <div className="sm:col-span-2 flex items-center justify-between gap-3 pt-1">
              <span className="text-[11px] text-stone-500 font-mono tabular-nums">
                Pinned Coordinates: {lat.toFixed(5)}, {lng.toFixed(5)}
              </span>
              <button
                type="submit"
                disabled={creatingShop}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-50 min-h-[44px]"
              >
                {editingShop ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {creatingShop
                  ? 'Saving...'
                  : editingShop
                    ? 'Save Shop Changes'
                    : 'Publish Verified Shop'}
              </button>
            </div>
          </form>
        </section>
      )}

      {loading ? (
        <p className="text-xs text-stone-500">Loading admin directory...</p>
      ) : (
        <>
          {/* Shop Moderation */}
          <section className="rounded-2xl bg-white border border-stone-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-stone-900 flex items-center gap-2">
                <Store className="w-4 h-4 text-amber-700" />
                Sangrur Shops ({shops.length})
              </h3>
            </div>

            {shops.length === 0 ? (
              <p className="text-xs text-stone-500">
                No shops added yet. Use the Google Map picker above to add your first verified Sangrur storefront, or approve pending shopkeeper submissions.
              </p>
            ) : (
              <div className="divide-y divide-stone-100">
                {shops.map((shop) => (
                  <div
                    key={shop.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-stone-900">{shop.name}</p>
                      <p className="text-xs text-stone-500">
                        {shop.categoryName} · {shop.locality} · Status:{' '}
                        <span className="font-semibold text-stone-800">{shop.status}</span>
                        {typeof shop.lat === 'number' && typeof shop.lng === 'number'
                          ? ` · (${shop.lat.toFixed(4)}, ${shop.lng.toFixed(4)})`
                          : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleStartEditShop(shop)}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-50 min-h-[36px]"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      {shop.status !== ShopStatus.APPROVED && (
                        <button
                          type="button"
                          onClick={() => handleShopModeration(shop.id, ShopStatus.APPROVED)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 min-h-[36px]"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Approve
                        </button>
                      )}
                      {shop.status !== ShopStatus.SUSPENDED && (
                        <button
                          type="button"
                          onClick={() => handleShopModeration(shop.id, ShopStatus.SUSPENDED)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100 min-h-[36px]"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Suspend
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(shop)}
                        className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold border min-h-[36px] ${
                          shop.isFeatured
                            ? 'bg-amber-100 text-amber-900 border-amber-300'
                            : 'bg-white text-stone-700 border-stone-200'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        {shop.isFeatured ? 'Featured' : 'Feature'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Users & Role Permissions */}
          <section className="rounded-2xl bg-white border border-stone-200 p-5 space-y-4">
            <h3 className="font-display text-base font-bold text-stone-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-amber-700" />
              User Roles &amp; Shopkeeper Requests ({users.length})
            </h3>
            <div className="divide-y divide-stone-100">
              {users.map((u) => (
                <div
                  key={u.uid}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-stone-900">
                      {u.displayName}{' '}
                      <span className="text-xs font-normal text-stone-500">({u.email})</span>
                    </p>
                    <p className="text-xs text-stone-500">
                      Role: <strong className="text-stone-800">{u.role}</strong> · Request:{' '}
                      <strong className="text-amber-800">{u.shopkeeperStatus}</strong>
                      {u.businessName ? ` · ${u.businessName}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u, e.target.value as UserRole)}
                      aria-label={`Change role for ${u.displayName}`}
                      className="h-9 rounded-lg border border-stone-300 bg-white px-2.5 text-xs font-semibold text-stone-800"
                    >
                      <option value={UserRole.CUSTOMER}>Customer</option>
                      <option value={UserRole.SHOPKEEPER}>Shopkeeper</option>
                      <option value={UserRole.ADMIN}>Admin</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Modular Category Expansion */}
          <section className="rounded-2xl bg-white border border-stone-200 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-stone-900 flex items-center gap-2">
                <Layers className="w-4 h-4 text-amber-700" />
                Modular Categories &amp; Future Services
              </h3>
              {categories.length === 0 && (
                <button
                  type="button"
                  onClick={handleInitBaseCategories}
                  disabled={initCatsLoading}
                  className="rounded-xl bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-50 min-h-[36px]"
                >
                  {initCatsLoading ? 'Adding...' : 'Initialize 5 Base Categories'}
                </button>
              )}
            </div>

            <form onSubmit={handleAddCategory} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                maxLength={VALIDATION_LIMITS.CATEGORY_NAME_MAX}
                placeholder="Category name (e.g. Footwear)"
                className="h-10 rounded-xl border border-stone-300 px-3 text-xs"
              />
              <input
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                maxLength={VALIDATION_LIMITS.CATEGORY_DESC_MAX}
                placeholder="Short description"
                className="h-10 rounded-xl border border-stone-300 px-3 text-xs"
              />
              <select
                value={catIcon}
                onChange={(e) => setCatIcon(e.target.value)}
                className="h-10 rounded-xl border border-stone-300 bg-white px-3 text-xs"
              >
                {ICON_OPTIONS.map((ic) => (
                  <option key={ic} value={ic}>
                    Icon: {ic}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="h-10 rounded-xl bg-stone-900 px-4 text-xs font-semibold text-white hover:bg-stone-800"
              >
                Add Category
              </button>
            </form>

            <div className="divide-y divide-stone-100">
              {categories.map((cat) => (
                <div key={cat.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-stone-900">{cat.name}</p>
                    <p className="text-xs text-stone-500">{cat.description || cat.slug}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleCategory(cat)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold border min-h-[36px] ${
                      cat.isActive
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-stone-100 text-stone-600 border-stone-200'
                    }`}
                  >
                    {cat.isActive ? 'Active' : 'Hidden'}
                  </button>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
