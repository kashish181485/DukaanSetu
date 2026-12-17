import React, { useState } from 'react';
import { Bookmark, CheckCircle2, Clock, MapPin, MessageCircle, Phone, Star, Store, Tag, XCircle } from 'lucide-react';
import { buildWhatsAppUrl, formatPhoneForTel, getShopOpenStatus, resolveShopImage } from '../lib/sangrurData';
import type { Shop } from '../types/dukaansetu';

interface ShopCardProps {
  shop: Shop;
  isSaved?: boolean;
  onToggleSave?: (shop: Shop) => void;
  onSelect: (shop: Shop) => void;
}

export const ShopCard: React.FC<ShopCardProps> = ({
  shop,
  isSaved = false,
  onToggleSave,
  onSelect,
}) => {
  const [imgError, setImgError] = useState(false);
  const openStatus = getShopOpenStatus(shop);
  const imageSrc = resolveShopImage(shop.imageKey);

  return (
    <article
      onClick={() => onSelect(shop)}
      className="group cursor-pointer rounded-2xl bg-white border border-stone-200/90 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md flex flex-col"
    >
      {/* Storefront Imagery (4:3) with Zero-Broken-Image fallback */}
      <div className="relative aspect-[4/3] w-full bg-stone-100 overflow-hidden">
        {!imgError ? (
          <img
            src={imageSrc}
            alt={`${shop.name} in ${shop.locality}, Sangrur`}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-amber-50 to-stone-100 text-stone-500 p-4 text-center">
            <Store className="w-9 h-9 text-amber-700/70 mb-2" />
            <span className="text-xs font-medium text-stone-700">{shop.name}</span>
          </div>
        )}

        {/* Scrim for top/bottom readability */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/20 pointer-events-none" />

        {/* Status Indicator (explicit text + icon, never hue-only) */}
        <div className="absolute top-3 left-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold tracking-wide shadow-sm ${
              openStatus.isOpen
                ? 'bg-emerald-700 text-white'
                : 'bg-red-700 text-white'
            }`}
          >
            {openStatus.isOpen ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <XCircle className="w-3.5 h-3.5 shrink-0" />
            )}
            {openStatus.label}
          </span>
        </div>

        {/* Save / Bookmark button */}
        {onToggleSave && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(shop);
            }}
            aria-label={isSaved ? `Remove ${shop.name} from saved shops` : `Save ${shop.name}`}
            className="absolute top-2 right-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/90 text-stone-800 hover:bg-white transition-colors shadow-sm"
          >
            <Bookmark
              className={`w-4 h-4 ${isSaved ? 'fill-amber-700 text-amber-700' : 'text-stone-700'}`}
            />
          </button>
        )}

        {/* Offer Banner Overlay if applicable */}
        {shop.activeOfferLabel && (
          <div className="absolute bottom-2.5 left-3 right-3 flex items-center gap-1.5 rounded-lg bg-amber-50/95 backdrop-blur-sm px-2.5 py-1.5 text-xs font-semibold text-amber-950 border border-amber-200/80 shadow-sm">
            <Tag className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span className="truncate">{shop.activeOfferLabel}</span>
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          {/* Quiet unboxed metadata line */}
          <div className="flex items-center justify-between gap-2 text-xs text-stone-500">
            <div className="flex items-center gap-1.5 truncate">
              <span className="font-medium text-amber-800">{shop.categoryName}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{shop.locality}</span>
            </div>
            <div className="flex items-center gap-1 shrink-0 text-stone-800 font-semibold tabular-nums">
              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              <span>{shop.ratingCount > 0 ? shop.ratingAvg.toFixed(1) : 'New'}</span>
              {shop.ratingCount > 0 && (
                <span className="text-stone-400 font-normal">({shop.ratingCount})</span>
              )}
            </div>
          </div>

          {/* Shop Name */}
          <h3 className="mt-1.5 font-display text-base font-bold text-stone-900 leading-snug line-clamp-1">
            {shop.name}
          </h3>

          {/* Address */}
          <p className="mt-1.5 flex items-start gap-1.5 text-xs text-stone-600 leading-relaxed line-clamp-2">
            <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
            <span>{shop.address}</span>
          </p>

          {/* Opening Hours summary */}
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-stone-500 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-stone-400 shrink-0" />
            <span>{openStatus.detail}</span>
          </p>
        </div>

        {/* Direct Contact Actions: Call & WhatsApp */}
        <div className="pt-2 border-t border-stone-100 grid grid-cols-2 gap-2.5">
          <a
            href={`tel:${formatPhoneForTel(shop.phone)}`}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 transition-colors min-h-[44px]"
          >
            <Phone className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            Call
          </a>
          <a
            href={buildWhatsAppUrl(shop.whatsapp, shop.name)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 transition-colors min-h-[44px]"
          >
            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
            WhatsApp
          </a>
        </div>
      </div>
    </article>
  );
};
