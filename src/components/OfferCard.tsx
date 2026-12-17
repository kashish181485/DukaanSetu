import React from 'react';
import { ArrowUpRight, Calendar, MapPin, MessageCircle, Phone, Tag } from 'lucide-react';
import { buildWhatsAppUrl, formatPhoneForTel } from '../lib/sangrurData';
import type { Offer, Shop } from '../types/dukaansetu';

interface OfferCardProps {
  offer: Offer;
  shop?: Shop;
  onOpenShop: (shopId: string) => void;
}

export const OfferCard: React.FC<OfferCardProps> = ({ offer, shop, onOpenShop }) => {
  return (
    <article className="rounded-2xl bg-white border border-stone-200/90 p-4 sm:p-5 flex flex-col justify-between gap-4 hover:shadow-md transition-all duration-200">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
            <Tag className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            {offer.badgeLabel}
          </span>
          <span className="text-xs font-medium text-stone-500">
            {offer.categoryName} · {offer.locality}
          </span>
        </div>

        <h3 className="mt-3 font-display text-base font-bold text-stone-900 leading-snug">
          {offer.title}
        </h3>

        <p className="mt-1.5 text-xs text-stone-600 leading-relaxed line-clamp-2">
          {offer.description}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
          <button
            type="button"
            onClick={() => onOpenShop(offer.shopId)}
            className="inline-flex items-center gap-1 font-semibold text-amber-800 hover:underline"
          >
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            {offer.shopName}
            <ArrowUpRight className="w-3 h-3" />
          </button>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            Valid till {offer.validUntil}
          </span>
        </div>
      </div>

      <div className="pt-3 border-t border-stone-100 flex items-center gap-2">
        {shop ? (
          <>
            <a
              href={`tel:${formatPhoneForTel(shop.phone)}`}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 transition-colors min-h-[44px]"
            >
              <Phone className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              Call
            </a>
            <a
              href={buildWhatsAppUrl(shop.whatsapp, shop.name)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 transition-colors min-h-[44px]"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              WhatsApp
            </a>
          </>
        ) : (
          <button
            type="button"
            onClick={() => onOpenShop(offer.shopId)}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition-colors min-h-[44px]"
          >
            View Shop Details
          </button>
        )}
      </div>
    </article>
  );
};
