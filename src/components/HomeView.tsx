import React from 'react';
import { ArrowRight, CheckCircle2, MapPin, Search, X } from 'lucide-react';
import { getShopOpenStatus, IMAGE_ASSETS, SANGRUR_LOCALITIES } from '../lib/sangrurData';
import type { Category, Offer, Shop } from '../types/dukaansetu';
import { CategoryIcon } from './CategoryIcon';
import { OfferCard } from './OfferCard';
import { ShopCard } from './ShopCard';

interface HomeViewProps {
  categories: Category[];
  shops: Shop[];
  offers: Offer[];
  savedShopIds: Set<string>;
  searchQuery: string;
  selectedCategory: string;
  selectedLocality: string;
  openOnly: boolean;
  onSearchChange: (q: string) => void;
  onCategoryChange: (catName: string) => void;
  onLocalityChange: (loc: string) => void;
  onOpenOnlyChange: (val: boolean) => void;
  onSelectShop: (shop: Shop) => void;
  onOpenShopById: (shopId: string) => void;
  onToggleSave: (shop: Shop) => void;
  onGoToExplore: () => void;
  onGoToOffers: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  categories,
  shops,
  offers,
  savedShopIds,
  searchQuery,
  selectedCategory,
  selectedLocality,
  openOnly,
  onSearchChange,
  onCategoryChange,
  onLocalityChange,
  onOpenOnlyChange,
  onSelectShop,
  onOpenShopById,
  onToggleSave,
  onGoToExplore,
  onGoToOffers,
}) => {
  const shopMap = new Map<string, Shop>(shops.map((s) => [s.id, s]));

  const filteredShops = shops.filter((shop) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      shop.name.toLowerCase().includes(q) ||
      shop.categoryName.toLowerCase().includes(q) ||
      shop.locality.toLowerCase().includes(q) ||
      shop.address.toLowerCase().includes(q) ||
      shop.activeOfferLabel.toLowerCase().includes(q) ||
      shop.highlights.some((h) => h.toLowerCase().includes(q));

    const matchesCategory =
      selectedCategory === 'All' || shop.categoryName.toLowerCase() === selectedCategory.toLowerCase();

    const matchesLocality =
      selectedLocality === 'All Sangrur' || shop.locality === selectedLocality;

    const matchesOpen = !openOnly || getShopOpenStatus(shop).isOpen;

    return matchesSearch && matchesCategory && matchesLocality && matchesOpen;
  });

  const featuredOffers = offers.filter((o) => o.isActive && o.isFeatured).slice(0, 4);
  const displayOffers = featuredOffers.length > 0 ? featuredOffers : offers.filter((o) => o.isActive).slice(0, 4);
  const openCount = shops.filter((s) => getShopOpenStatus(s).isOpen).length;

  return (
    <div className="space-y-8">
      {/* Hero Banner & Search Bar */}
      <section className="relative rounded-3xl overflow-hidden bg-stone-900 text-white shadow-sm">
        <img
          src={IMAGE_ASSETS.hero}
          alt="Sangrur local market shops"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-stone-950/90 via-stone-900/65 to-stone-900/45" />

        <div className="relative p-5 sm:p-8 lg:p-10 max-w-3xl">
          <div className="flex items-center gap-2 text-xs font-medium text-amber-200">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span>Sangrur City Marketplace</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{openCount} of {shops.length} shops open right now</span>
          </div>

          <h1 className="mt-2.5 font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight leading-tight text-balance">
            Find trusted local shops in Sangrur before you step out
          </h1>
          <p className="mt-2 text-sm sm:text-base text-stone-200 max-w-xl leading-relaxed">
            Check live opening status, browse in-store festive offers, and call or WhatsApp shopkeepers directly.
          </p>

          {/* Search Bar */}
          <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search shops, products or categories..."
                aria-label="Search shops, products or categories"
                className="w-full h-12 pl-10 pr-10 rounded-xl bg-white text-sm text-stone-900 placeholder:text-stone-500 shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-stone-400 hover:text-stone-700"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => onOpenOnlyChange(!openOnly)}
              className={`h-12 px-4 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 border ${
                openOnly
                  ? 'bg-emerald-700 text-white border-emerald-600'
                  : 'bg-white/95 text-stone-900 border-white/30 hover:bg-white'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Open Now Only
            </button>
          </div>
        </div>
      </section>

      {/* Category Section */}
      <section aria-labelledby="categories-heading">
        <div className="flex items-center justify-between mb-3.5">
          <h2 id="categories-heading" className="font-display text-lg sm:text-xl font-bold text-stone-900">
            Browse by Category
          </h2>
          {selectedCategory !== 'All' && (
            <button
              type="button"
              onClick={() => onCategoryChange('All')}
              className="text-xs font-semibold text-amber-800 hover:underline min-h-[36px]"
            >
              Show All
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => onCategoryChange('All')}
            className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 min-h-[44px] border ${
              selectedCategory === 'All'
                ? 'bg-stone-900 text-white border-stone-900 shadow-sm'
                : 'bg-white text-stone-700 border-stone-200 hover:border-stone-300'
            }`}
          >
            All Shops
          </button>

          {categories.map((cat) => {
            const active = selectedCategory.toLowerCase() === cat.name.toLowerCase();
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onCategoryChange(active ? 'All' : cat.name)}
                className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 min-h-[44px] border ${
                  active
                    ? 'bg-amber-700 text-white border-amber-700 shadow-sm'
                    : 'bg-white text-stone-800 border-stone-200 hover:border-amber-300 hover:bg-amber-50/40'
                }`}
              >
                <CategoryIcon iconKey={cat.iconKey} className="w-4 h-4 shrink-0" />
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured Local Offers Section */}
      {displayOffers.length > 0 && !searchQuery && selectedCategory === 'All' && (
        <section aria-labelledby="featured-offers-heading">
          <div className="flex items-center justify-between mb-3.5">
            <div>
              <h2 id="featured-offers-heading" className="font-display text-lg sm:text-xl font-bold text-stone-900">
                Featured Local Offers
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Walk-in deals active across Sangrur markets today
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToOffers}
              className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 hover:underline min-h-[40px] whitespace-nowrap"
            >
              All Offers
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayOffers.slice(0, 3).map((offer) => (
              <OfferCard
                key={offer.id}
                offer={offer}
                shop={shopMap.get(offer.shopId)}
                onOpenShop={onOpenShopById}
              />
            ))}
          </div>
        </section>
      )}

      {/* Nearby Shops Section */}
      <section aria-labelledby="nearby-shops-heading">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 id="nearby-shops-heading" className="font-display text-lg sm:text-xl font-bold text-stone-900">
              {selectedCategory === 'All' ? 'Nearby Shops in Sangrur' : `${selectedCategory} Shops in Sangrur`}
            </h2>
            <p className="text-xs text-stone-500 mt-0.5 tabular-nums">
              Showing {filteredShops.length} {filteredShops.length === 1 ? 'shop' : 'shops'}
              {selectedLocality !== 'All Sangrur' ? ` near ${selectedLocality}` : ''}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedLocality}
              onChange={(e) => onLocalityChange(e.target.value)}
              aria-label="Filter by Sangrur locality"
              className="h-10 rounded-xl border border-stone-200 bg-white px-3 text-xs font-semibold text-stone-800 focus:outline-none focus:ring-2 focus:ring-amber-600"
            >
              {SANGRUR_LOCALITIES.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onGoToExplore}
              className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 h-10 text-xs font-semibold text-stone-700 hover:bg-stone-50 whitespace-nowrap"
            >
              Full Directory
            </button>
          </div>
        </div>

        {filteredShops.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredShops.map((shop) => (
              <ShopCard
                key={shop.id}
                shop={shop}
                isSaved={savedShopIds.has(shop.id)}
                onToggleSave={onToggleSave}
                onSelect={onSelectShop}
              />
            ))}
          </div>
        ) : shops.length === 0 ? (
          <div className="rounded-2xl bg-white border border-stone-200 p-8 text-center">
            <p className="text-sm font-semibold text-stone-900">
              Verified Sangrur shops are being onboarded
            </p>
            <p className="mt-1 text-xs text-stone-500 max-w-md mx-auto">
              Only shops pinned from the Admin Map or verified by shopkeepers appear here. Check back soon or sign in via Profile to manage your store.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl bg-white border border-stone-200 p-8 text-center">
            <p className="text-sm font-semibold text-stone-900">No matching Sangrur shops found</p>
            <p className="mt-1 text-xs text-stone-500">
              Try clearing your search or switching to All Sangrur localities.
            </p>
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onCategoryChange('All');
                onLocalityChange('All Sangrur');
                onOpenOnlyChange(false);
              }}
              className="mt-4 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 min-h-[40px]"
            >
              Reset Filters
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
