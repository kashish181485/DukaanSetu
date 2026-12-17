import React, { useState } from 'react';
import { Tag } from 'lucide-react';
import type { Category, Offer, Shop } from '../types/dukaansetu';
import { OfferCard } from './OfferCard';

interface OffersViewProps {
  categories: Category[];
  offers: Offer[];
  shops: Shop[];
  onOpenShopById: (shopId: string) => void;
}

export const OffersView: React.FC<OffersViewProps> = ({
  categories,
  offers,
  shops,
  onOpenShopById,
}) => {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const shopMap = new Map<string, Shop>(shops.map((s) => [s.id, s]));

  const activeOffers = offers.filter((o) => {
    if (!o.isActive) return false;
    if (selectedCategory === 'All') return true;
    return o.categoryName.toLowerCase() === selectedCategory.toLowerCase();
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-bold text-stone-900">Local Offers in Sangrur</h1>
          <p className="text-sm text-stone-600 mt-0.5">
            In-store promotions and festive discounts published directly by local shopkeepers.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 tabular-nums">
          <Tag className="w-3.5 h-3.5" />
          {activeOffers.length} active {activeOffers.length === 1 ? 'offer' : 'offers'}
        </span>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setSelectedCategory('All')}
          className={`rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 border min-h-[40px] ${
            selectedCategory === 'All'
              ? 'bg-stone-900 text-white border-stone-900'
              : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
          }`}
        >
          All Categories
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategory(cat.name)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 border min-h-[40px] ${
              selectedCategory === cat.name
                ? 'bg-amber-700 text-white border-amber-700'
                : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {activeOffers.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeOffers.map((offer) => (
            <OfferCard
              key={offer.id}
              offer={offer}
              shop={shopMap.get(offer.shopId)}
              onOpenShop={onOpenShopById}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-stone-200 p-8 text-center">
          <p className="text-sm font-semibold text-stone-900">No offers in this category right now</p>
          <p className="mt-1 text-xs text-stone-500">Check other categories or browse all local shops.</p>
        </div>
      )}
    </div>
  );
};
