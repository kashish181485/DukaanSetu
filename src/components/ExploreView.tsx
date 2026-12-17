import React, { useMemo, useState } from 'react';
import { CheckCircle2, Search, SlidersHorizontal, Tag, X } from 'lucide-react';
import { getShopOpenStatus, SANGRUR_LOCALITIES } from '../lib/sangrurData';
import type { Category, Shop } from '../types/dukaansetu';
import { ShopCard } from './ShopCard';

interface ExploreViewProps {
  categories: Category[];
  shops: Shop[];
  savedShopIds: Set<string>;
  onSelectShop: (shop: Shop) => void;
  onToggleSave: (shop: Shop) => void;
}

export const ExploreView: React.FC<ExploreViewProps> = ({
  categories,
  shops,
  savedShopIds,
  onSelectShop,
  onToggleSave,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [locality, setLocality] = useState('All Sangrur');
  const [openOnly, setOpenOnly] = useState(false);
  const [offersOnly, setOffersOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'rating' | 'open' | 'name'>('open');

  const results = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = shops.filter((s) => {
      const matchesQ =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.categoryName.toLowerCase().includes(q) ||
        s.locality.toLowerCase().includes(q) ||
        s.address.toLowerCase().includes(q) ||
        s.highlights.some((h) => h.toLowerCase().includes(q));
      const matchesCat = category === 'All' || s.categoryName.toLowerCase() === category.toLowerCase();
      const matchesLoc = locality === 'All Sangrur' || s.locality === locality;
      const matchesOpen = !openOnly || getShopOpenStatus(s).isOpen;
      const matchesOffer = !offersOnly || Boolean(s.activeOfferLabel);
      return matchesQ && matchesCat && matchesLoc && matchesOpen && matchesOffer;
    });

    return filtered.sort((a, b) => {
      if (sortBy === 'rating') return b.ratingAvg - a.ratingAvg;
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      const aOpen = getShopOpenStatus(a).isOpen ? 1 : 0;
      const bOpen = getShopOpenStatus(b).isOpen ? 1 : 0;
      if (aOpen !== bOpen) return bOpen - aOpen;
      return b.ratingAvg - a.ratingAvg;
    });
  }, [shops, search, category, locality, openOnly, offersOnly, sortBy]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-stone-900">Explore Sangrur Markets</h1>
          <p className="text-sm text-stone-600 mt-0.5">
            Browse every verified local storefront by bazaar gate, category, and live status.
          </p>
        </div>
        <span className="text-xs font-semibold text-stone-500 tabular-nums">
          {results.length} {results.length === 1 ? 'shop' : 'shops'} found
        </span>
      </div>

      {/* Filter Toolbar */}
      <div className="rounded-2xl bg-white border border-stone-200 p-4 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search shops, products or categories..."
              className="w-full h-11 pl-10 pr-9 rounded-xl border border-stone-200 bg-stone-50 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-600 focus:bg-white"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter by category"
              className="h-11 rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs font-semibold text-stone-800 focus:outline-none focus:ring-2 focus:ring-amber-600"
            >
              <option value="All">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>

            <div className="inline-flex items-center gap-1.5 h-11 rounded-xl border border-stone-200 bg-stone-50 px-3">
              <SlidersHorizontal className="w-3.5 h-3.5 text-stone-500" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'rating' | 'open' | 'name')}
                aria-label="Sort shops"
                className="bg-transparent text-xs font-semibold text-stone-800 focus:outline-none"
              >
                <option value="open">Open First</option>
                <option value="rating">Highest Rated</option>
                <option value="name">Name (A–Z)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Locality & Quick Toggles */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setOpenOnly(!openOnly)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors min-h-[40px] ${
              openOnly
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Open Now
          </button>

          <button
            type="button"
            onClick={() => setOffersOnly(!offersOnly)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors min-h-[40px] ${
              offersOnly
                ? 'bg-amber-700 text-white border-amber-700'
                : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            Has Offers
          </button>

          <span className="h-5 w-px bg-stone-200 shrink-0 mx-1" aria-hidden="true" />

          {SANGRUR_LOCALITIES.map((loc) => (
            <button
              key={loc}
              type="button"
              onClick={() => setLocality(loc)}
              className={`rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors min-h-[40px] ${
                locality === loc
                  ? 'bg-stone-900 text-white border-stone-900'
                  : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
              }`}
            >
              {loc}
            </button>
          ))}
        </div>
      </div>

      {results.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {results.map((shop) => (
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
          <p className="text-sm font-semibold text-stone-900">No verified shops published yet</p>
          <p className="mt-1 text-xs text-stone-500">
            Sangrur shops added via the Admin Map or verified shopkeepers will appear here.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-stone-200 p-8 text-center">
          <p className="text-sm font-semibold text-stone-900">No shops match those filters</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('All');
              setLocality('All Sangrur');
              setOpenOnly(false);
              setOffersOnly(false);
            }}
            className="mt-3 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 min-h-[40px]"
          >
            Clear All Filters
          </button>
        </div>
      )}
    </div>
  );
};
