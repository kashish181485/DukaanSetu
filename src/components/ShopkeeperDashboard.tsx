import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  Power,
  Sparkles,
  Store,
  Tag,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getShopOpenStatus, SANGRUR_LOCALITIES, WEEKLY_OFF_DAYS } from '../lib/sangrurData';
import {
  createOffer,
  createShop,
  deleteOffer,
  fetchMyOffers,
  fetchMyShops,
  toggleOfferActive,
  updateOfferDetails,
  updateShopDetails,
} from '../services/dukaanService';
import {
  ShopStatus,
  VALIDATION_LIMITS,
  type Category,
  type Offer,
  type Shop,
} from '../types/dukaansetu';

interface ShopkeeperDashboardProps {
  categories: Category[];
  onDataChanged: () => Promise<void>;
}

const IMAGE_THEMES = [
  { key: 'clothing', label: 'Clothing & Phulkari' },
  { key: 'cosmetics', label: 'Cosmetics & Beauty' },
  { key: 'food', label: 'Food & Sweets' },
  { key: 'grocery', label: 'Grocery & Dry Fruits' },
  { key: 'electronics', label: 'Electronics & Mobiles' },
];

export const ShopkeeperDashboard: React.FC<ShopkeeperDashboardProps> = ({
  categories,
  onDataChanged,
}) => {
  const { user, isAdmin } = useAuth();
  const [myShops, setMyShops] = useState<Shop[]>([]);
  const [myOffers, setMyOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [showShopForm, setShowShopForm] = useState(false);
  const [editingShop, setEditingShop] = useState<Shop | null>(null);
  const [offerShop, setOfferShop] = useState<Shop | null>(null);
  const [editingOffer, setEditingOffer] = useState<Offer | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Shop Form State (used for both Register New Shop and Edit Existing Shop)
  const [shopName, setShopName] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || 'cat-clothing');
  const [locality, setLocality] = useState<string>(SANGRUR_LOCALITIES[1]);
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [openTime, setOpenTime] = useState('09:30');
  const [closeTime, setCloseTime] = useState('21:00');
  const [weeklyOff, setWeeklyOff] = useState('None');
  const [description, setDescription] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [imageKey, setImageKey] = useState('clothing');
  const [activeOfferLabel, setActiveOfferLabel] = useState('');

  // Offer Form State (used for both Create Offer and Edit Offer)
  const [offerTitle, setOfferTitle] = useState('');
  const [offerBadge, setOfferBadge] = useState('');
  const [offerDesc, setOfferDesc] = useState('');
  const [offerValidUntil, setOfferValidUntil] = useState('2026-12-31');
  const [offerIsActive, setOfferIsActive] = useState(true);
  const [highlightOnCard, setHighlightOnCard] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadOwnData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [shopsData, offersData] = await Promise.all([
        fetchMyShops(user.uid),
        fetchMyOffers(user.uid),
      ]);
      setMyShops(shopsData);
      setMyOffers(offersData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOwnData();
  }, [user?.uid]);

  useEffect(() => {
    if (categories.length > 0 && !categories.some((c) => c.id === categoryId)) {
      setCategoryId(categories[0].id);
    }
  }, [categories]);

  const resetShopForm = () => {
    setShopName('');
    setCategoryId(categories[0]?.id || 'cat-clothing');
    setLocality(SANGRUR_LOCALITIES[1]);
    setAddress('');
    setPhone('');
    setWhatsapp('');
    setOpenTime('09:30');
    setCloseTime('21:00');
    setWeeklyOff('None');
    setDescription('');
    setHighlightsText('');
    setImageKey('clothing');
    setActiveOfferLabel('');
    setEditingShop(null);
  };

  const openEditShopForm = (shop: Shop) => {
    setEditingShop(shop);
    setShowShopForm(true);
    setShopName(shop.name);
    setCategoryId(shop.categoryId);
    setLocality(shop.locality);
    setAddress(shop.address);
    setPhone(shop.phone);
    setWhatsapp(shop.whatsapp);
    setOpenTime(shop.openTime);
    setCloseTime(shop.closeTime);
    setWeeklyOff(shop.weeklyOff || 'None');
    setDescription(shop.description);
    setHighlightsText(shop.highlights.join(', '));
    setImageKey(shop.imageKey || 'clothing');
    setActiveOfferLabel(shop.activeOfferLabel || '');
    setStatusMsg(null);
  };

  const handleSaveShop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const selectedCat = categories.find((c) => c.id === categoryId) || categories[0];
    if (!selectedCat) {
      setStatusMsg({
        type: 'error',
        text: 'Categories are not initialized yet. Ask an Admin to add categories first.',
      });
      return;
    }
    setSubmitting(true);
    setStatusMsg(null);
    try {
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
          description,
          highlights,
          imageKey,
          activeOfferLabel,
        });
        setStatusMsg({
          type: 'success',
          text: `Updated storefront details for "${shopName}".`,
        });
      } else {
        await createShop(user.uid, isAdmin, {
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
          description,
          highlights,
          imageKey,
          activeOfferLabel,
        });
        setStatusMsg({
          type: 'success',
          text: isAdmin
            ? 'Shop published directly to Sangrur directory!'
            : 'Shop submitted! An Admin will review and verify it shortly.',
        });
      }

      resetShopForm();
      setShowShopForm(false);
      await loadOwnData();
      await onDataChanged();
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not save shop details.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePause = async (shop: Shop) => {
    setStatusMsg(null);
    try {
      await updateShopDetails(shop, { isTemporarilyClosed: !shop.isTemporarilyClosed });
      await loadOwnData();
      await onDataChanged();
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update open status.',
      });
    }
  };

  const openCreateOfferForm = (shop: Shop) => {
    setEditingOffer(null);
    setOfferShop(shop);
    setOfferTitle('');
    setOfferBadge('');
    setOfferDesc('');
    setOfferValidUntil('2026-12-31');
    setOfferIsActive(true);
    setHighlightOnCard(true);
    setStatusMsg(null);
  };

  const openEditOfferForm = (offer: Offer) => {
    setOfferShop(null);
    setEditingOffer(offer);
    setOfferTitle(offer.title);
    setOfferBadge(offer.badgeLabel);
    setOfferDesc(offer.description);
    setOfferValidUntil(offer.validUntil);
    setOfferIsActive(offer.isActive);
    setHighlightOnCard(true);
    setStatusMsg(null);
  };

  const handleSaveOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!offerShop && !editingOffer) return;

    setSubmitting(true);
    setStatusMsg(null);
    try {
      if (editingOffer) {
        await updateOfferDetails(editingOffer, {
          title: offerTitle,
          badgeLabel: offerBadge,
          description: offerDesc,
          validUntil: offerValidUntil,
          isActive: offerIsActive,
        });
        const parentShop = myShops.find((s) => s.id === editingOffer.shopId);
        if (parentShop && highlightOnCard) {
          await updateShopDetails(parentShop, { activeOfferLabel: offerBadge });
        }
        setEditingOffer(null);
        setStatusMsg({ type: 'success', text: 'Offer updated successfully!' });
      } else if (offerShop) {
        await createOffer(offerShop, user.uid, isAdmin, {
          title: offerTitle,
          badgeLabel: offerBadge,
          description: offerDesc,
          validUntil: offerValidUntil,
        });
        if (highlightOnCard) {
          await updateShopDetails(offerShop, { activeOfferLabel: offerBadge });
        }
        setOfferShop(null);
        setStatusMsg({ type: 'success', text: 'Local offer published!' });
      }

      setOfferTitle('');
      setOfferBadge('');
      setOfferDesc('');
      await loadOwnData();
      await onDataChanged();
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save offer.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePinOfferToShopCard = async (offer: Offer) => {
    const parentShop = myShops.find((s) => s.id === offer.shopId);
    if (!parentShop) return;
    try {
      await updateShopDetails(parentShop, { activeOfferLabel: offer.badgeLabel });
      setStatusMsg({
        type: 'success',
        text: `"${offer.badgeLabel}" is now highlighted on ${parentShop.name}'s card.`,
      });
      await loadOwnData();
      await onDataChanged();
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not update shop offer label.',
      });
    }
  };

  const handleToggleOffer = async (offer: Offer) => {
    try {
      await toggleOfferActive(offer);
      await loadOwnData();
      await onDataChanged();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteOffer = async (offerId: string) => {
    try {
      await deleteOffer(offerId);
      await loadOwnData();
      await onDataChanged();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-stone-900">Shopkeeper Studio</h2>
          <p className="text-xs text-stone-600 mt-0.5">
            Edit your storefront columns, opening timings, live OPEN/CLOSED switch, and choose which offers to display.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (showShopForm) {
              resetShopForm();
              setShowShopForm(false);
            } else {
              resetShopForm();
              setShowShopForm(true);
            }
          }}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-amber-800 transition-colors min-h-[44px] whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          {showShopForm ? 'Cancel' : 'Submit New Shop'}
        </button>
      </div>

      {statusMsg && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* Register or Edit Shop Form */}
      {showShopForm && (
        <form onSubmit={handleSaveShop} className="rounded-2xl bg-white border border-stone-200 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-stone-900">
              {editingShop ? `Edit Storefront: ${editingShop.name}` : 'New Sangrur Shop Listing'}
            </h3>
            <button
              type="button"
              onClick={() => {
                resetShopForm();
                setShowShopForm(false);
              }}
              className="text-xs font-semibold text-stone-500 hover:text-stone-900"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Shop Name *</label>
              <input
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                maxLength={VALIDATION_LIMITS.SHOP_NAME_MAX}
                placeholder="e.g. Grewal Cloth House"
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
                {categories.map((c) => (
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
              <label className="block text-xs font-semibold text-stone-700 mb-1">Storefront Photo Theme</label>
              <select
                value={imageKey}
                onChange={(e) => setImageKey(e.target.value)}
                className="w-full h-11 rounded-xl border border-stone-300 px-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-600"
              >
                {IMAGE_THEMES.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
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
                placeholder="Shop No., Market / Gate Road, Sangrur"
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

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Products / Highlights (comma-separated)
              </label>
              <input
                value={highlightsText}
                onChange={(e) => setHighlightsText(e.target.value)}
                placeholder="e.g. Cotton Suits, Bridal Lehengas, Phulkari Dupattas"
                className="w-full h-11 rounded-xl border border-stone-300 px-3 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Shop Card Offer Highlight (leave blank to hide badge)
              </label>
              <input
                value={activeOfferLabel}
                onChange={(e) => setActiveOfferLabel(e.target.value)}
                maxLength={VALIDATION_LIMITS.OFFER_LABEL_MAX}
                placeholder="e.g. Flat 15% Off Winter Collection"
                className="w-full h-11 rounded-xl border border-stone-300 px-3 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-700 mb-1">Description *</label>
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={VALIDATION_LIMITS.SHOP_DESC_MAX}
                placeholder="Tell Sangrur shoppers what makes your store special..."
                className="w-full rounded-xl border border-stone-300 p-3 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-stone-900 px-5 py-3 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-50 min-h-[44px]"
          >
            {submitting
              ? 'Saving...'
              : editingShop
                ? 'Save Shop Changes'
                : 'Submit Shop for Verification'}
          </button>
        </form>
      )}

      {/* Offer Creation or Edit Form */}
      {(offerShop || editingOffer) && (
        <form onSubmit={handleSaveOffer} className="rounded-2xl bg-amber-50/70 border border-amber-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-stone-900">
              {editingOffer
                ? `Edit Offer (${editingOffer.shopName})`
                : `Publish Offer for ${offerShop?.name}`}
            </h3>
            <button
              type="button"
              onClick={() => {
                setOfferShop(null);
                setEditingOffer(null);
              }}
              className="text-xs font-semibold text-stone-600 hover:text-stone-900"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Offer Headline *</label>
              <input
                required
                value={offerTitle}
                onChange={(e) => setOfferTitle(e.target.value)}
                maxLength={VALIDATION_LIMITS.OFFER_TITLE_MAX}
                placeholder="e.g. 20% Off Festive Wear"
                className="w-full h-11 rounded-xl border border-stone-300 bg-white px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Short Offer Badge *</label>
              <input
                required
                value={offerBadge}
                onChange={(e) => setOfferBadge(e.target.value)}
                maxLength={VALIDATION_LIMITS.OFFER_BADGE_MAX}
                placeholder="e.g. 20% OFF"
                className="w-full h-11 rounded-xl border border-stone-300 bg-white px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Valid Until *</label>
              <input
                type="date"
                value={offerValidUntil}
                onChange={(e) => setOfferValidUntil(e.target.value)}
                className="w-full h-11 rounded-xl border border-stone-300 bg-white px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Offer Details *</label>
              <input
                required
                value={offerDesc}
                onChange={(e) => setOfferDesc(e.target.value)}
                maxLength={VALIDATION_LIMITS.OFFER_DESC_MAX}
                placeholder="Details for walk-in customers"
                className="w-full h-11 rounded-xl border border-stone-300 bg-white px-3 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-stone-700">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={highlightOnCard}
                onChange={(e) => setHighlightOnCard(e.target.checked)}
                className="rounded border-stone-300 text-amber-700 focus:ring-amber-600"
              />
              <span>Show this badge as the featured offer on my shop card</span>
            </label>

            {editingOffer && (
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={offerIsActive}
                  onChange={(e) => setOfferIsActive(e.target.checked)}
                  className="rounded border-stone-300 text-amber-700 focus:ring-amber-600"
                />
                <span>Offer is active</span>
              </label>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-amber-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-amber-800 min-h-[44px]"
          >
            {submitting ? 'Saving...' : editingOffer ? 'Save Offer Changes' : 'Publish Offer'}
          </button>
        </form>
      )}

      {/* My Shops List */}
      <div className="space-y-3">
        <h3 className="font-display text-sm font-bold text-stone-900">My Storefronts</h3>
        {loading ? (
          <p className="text-xs text-stone-500">Loading your shops...</p>
        ) : myShops.length === 0 ? (
          <div className="rounded-2xl bg-white border border-stone-200 p-6 text-center">
            <Store className="w-8 h-8 text-stone-400 mx-auto mb-2" />
            <p className="text-sm font-semibold text-stone-900">No shops registered under this account yet</p>
            <p className="text-xs text-stone-500 mt-1">
              Click &ldquo;Submit New Shop&rdquo; above or ask the Admin to assign your verified Sangrur storefront.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {myShops.map((shop) => {
              const live = getShopOpenStatus(shop);
              return (
                <div
                  key={shop.id}
                  className="rounded-2xl bg-white border border-stone-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${
                          shop.status === ShopStatus.APPROVED
                            ? 'text-emerald-700'
                            : shop.status === ShopStatus.PENDING
                              ? 'text-amber-700'
                              : 'text-red-700'
                        }`}
                      >
                        {shop.status === ShopStatus.APPROVED ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : shop.status === ShopStatus.PENDING ? (
                          <Clock className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        {shop.status.toUpperCase()}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-stone-600">{shop.categoryName} · {shop.locality}</span>
                      <span aria-hidden="true">·</span>
                      <span className={live.isOpen ? 'text-emerald-700 font-semibold' : 'text-red-700 font-semibold'}>
                        {live.label}
                      </span>
                    </div>
                    <h4 className="font-display text-base font-bold text-stone-900">{shop.name}</h4>
                    <p className="text-xs text-stone-500">{shop.address}</p>
                    <p className="text-xs text-stone-500 tabular-nums">
                      Timings: {shop.openTime} – {shop.closeTime}
                      {shop.activeOfferLabel ? ` · Card Offer: "${shop.activeOfferLabel}"` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditShopForm(shop)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 min-h-[40px]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit Shop
                    </button>

                    <button
                      type="button"
                      onClick={() => handleTogglePause(shop)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold border min-h-[40px] ${
                        shop.isTemporarilyClosed
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-white text-stone-800 border-stone-300 hover:bg-stone-50'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      {shop.isTemporarilyClosed ? 'Reopen Shop' : 'Pause / Close'}
                    </button>

                    <button
                      type="button"
                      onClick={() => openCreateOfferForm(shop)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 min-h-[40px]"
                    >
                      <Tag className="w-3.5 h-3.5" />
                      Add Offer
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* My Offers List */}
      {myOffers.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-display text-sm font-bold text-stone-900">Your Offers (Editable)</h3>
          <div className="space-y-2.5">
            {myOffers.map((offer) => (
              <div
                key={offer.id}
                className="rounded-xl bg-white border border-stone-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-bold text-amber-800">
                    {offer.badgeLabel} · {offer.shopName}
                  </p>
                  <p className="text-sm font-semibold text-stone-900">{offer.title}</p>
                  <p className="text-xs text-stone-600">{offer.description}</p>
                  <p className="text-[11px] text-stone-500 tabular-nums mt-0.5">
                    Valid till {offer.validUntil}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditOfferForm(offer)}
                    className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-50 min-h-[36px]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePinOfferToShopCard(offer)}
                    title="Display this offer on the shop card"
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 min-h-[36px]"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Show on Card
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleOffer(offer)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold border min-h-[36px] ${
                      offer.isActive
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-stone-100 text-stone-600 border-stone-200'
                    }`}
                  >
                    {offer.isActive ? 'Active' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteOffer(offer.id)}
                    aria-label="Delete offer"
                    className="p-2 text-stone-400 hover:text-red-700 min-h-[36px] min-w-[36px] flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
