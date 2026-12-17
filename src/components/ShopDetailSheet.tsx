import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  Star,
  Tag,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { buildWhatsAppUrl, formatPhoneForTel, getShopOpenStatus, resolveShopImage } from '../lib/sangrurData';
import { fetchShopReviews, submitShopReview } from '../services/dukaanService';
import { VALIDATION_LIMITS, type Offer, type Review, type Shop } from '../types/dukaansetu';

interface ShopDetailSheetProps {
  shop: Shop | null;
  offers: Offer[];
  isSaved: boolean;
  isLiveFirestore: boolean;
  onToggleSave: (shop: Shop) => void;
  onShopRatingUpdated: (shopId: string, nextAvg: number, nextCount: number) => void;
  onClose: () => void;
}

export const ShopDetailSheet: React.FC<ShopDetailSheetProps> = ({
  shop,
  offers,
  isSaved,
  isLiveFirestore,
  onToggleSave,
  onShopRatingUpdated,
  onClose,
}) => {
  const { user, signIn } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!shop) return;
    setFeedback(null);
    setComment('');
    setRating(5);

    if (!isLiveFirestore) {
      setReviews([]);
      return;
    }

    let cancelled = false;
    setLoadingReviews(true);
    fetchShopReviews(shop.id)
      .then((list) => {
        if (!cancelled) setReviews(list);
      })
      .catch(() => {
        if (!cancelled) setReviews([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingReviews(false);
      });

    return () => {
      cancelled = true;
    };
  }, [shop, isLiveFirestore]);

  if (!shop) return null;

  const openStatus = getShopOpenStatus(shop);
  const shopOffers = offers.filter((o) => o.shopId === shop.id && o.isActive);
  const mapsUrl =
    typeof shop.lat === 'number' && typeof shop.lng === 'number'
      ? `https://www.google.com/maps/search/?api=1&query=${shop.lat},${shop.lng}${
          shop.placeId ? `&query_place_id=${encodeURIComponent(shop.placeId)}` : ''
        }`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${shop.name}, ${shop.address}, Sangrur, Punjab`,
        )}`;

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!isLiveFirestore) {
      setFeedback({
        type: 'error',
        text: 'Admin needs to initialize Sangrur shops in the database before posting live reviews.',
      });
      return;
    }
    const trimmed = comment.trim();
    if (!trimmed) {
      setFeedback({ type: 'error', text: 'Please share a brief note about your visit.' });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const { nextAvg, nextCount } = await submitShopReview(shop, user, rating, trimmed);
      onShopRatingUpdated(shop.id, nextAvg, nextCount);
      setReviews((prev) => [
        {
          id: `local-${Date.now()}`,
          shopId: shop.id,
          authorId: user.uid,
          authorName: user.displayName || 'Sangrur Shopper',
          rating,
          comment: trimmed,
        },
        ...prev,
      ]);
      setComment('');
      setFeedback({ type: 'success', text: 'Thank you! Your review has been posted.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to post review right now.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={shop.name}
        onClick={(e) => e.stopPropagation()}
        className="w-full md:max-w-2xl max-h-[calc(100dvh-env(safe-area-inset-top,0px)-1.5rem)] md:max-h-[90vh] bg-white rounded-t-3xl md:rounded-3xl overflow-hidden flex flex-col shadow-2xl border border-stone-200"
      >
        {/* Mobile Sheet Drag Handle */}
        <div className="md:hidden pt-3 pb-1 flex justify-center bg-white">
          <div className="w-10 h-1.5 rounded-full bg-stone-300" />
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto flex-1">
          {/* Header Image */}
          <div className="relative h-56 sm:h-64 w-full bg-stone-100">
            <img
              src={resolveShopImage(shop.imageKey)}
              alt={shop.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/30" />

            <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ${
                  openStatus.isOpen ? 'bg-emerald-700 text-white' : 'bg-red-700 text-white'
                }`}
              >
                {openStatus.isOpen ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <XCircle className="w-3.5 h-3.5" />
                )}
                {openStatus.label}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleSave(shop)}
                  aria-label={isSaved ? 'Remove bookmark' : 'Save shop'}
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-white/95 text-stone-900 flex items-center justify-center shadow-sm hover:bg-white"
                >
                  <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-amber-700 text-amber-700' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close shop details"
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-white/95 text-stone-900 flex items-center justify-center shadow-sm hover:bg-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="absolute bottom-4 left-4 right-4 text-white">
              <p className="text-xs font-medium text-amber-200">
                {shop.categoryName} · {shop.locality}, Sangrur
              </p>
              <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold leading-tight">
                {shop.name}
              </h2>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-6">
            {/* Key Facts Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 border-b border-stone-100">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-stone-900">Address</p>
                  <p className="text-xs text-stone-600 mt-0.5 leading-relaxed">{shop.address}</p>
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-amber-800 hover:underline"
                  >
                    Open in Google Maps
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-stone-900">Store Timings</p>
                  <p className="text-xs text-stone-600 mt-0.5 tabular-nums">
                    {shop.openTime} – {shop.closeTime} ({openStatus.detail})
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Weekly Off: {shop.weeklyOff || 'None'}
                  </p>
                </div>
              </div>
            </div>

            {/* About */}
            <div>
              <h3 className="font-display text-sm font-bold text-stone-900">About This Shop</h3>
              <p className="mt-1.5 text-sm text-stone-600 leading-relaxed">{shop.description}</p>
              {shop.highlights.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-stone-600">
                  {shop.highlights.map((item, idx) => (
                    <span key={item} className="inline-flex items-center gap-1.5">
                      {idx > 0 && <span aria-hidden="true" className="text-stone-300">·</span>}
                      <span className="font-medium text-stone-800">{item}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Active Offers */}
            {(shop.activeOfferLabel || shopOffers.length > 0) && (
              <div className="rounded-2xl bg-amber-50/70 border border-amber-200/80 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                  <Tag className="w-4 h-4 text-amber-700" />
                  <span>In-Store Offers at {shop.name}</span>
                </div>
                {shopOffers.length > 0 ? (
                  <div className="space-y-2">
                    {shopOffers.map((offer) => (
                      <div key={offer.id} className="rounded-xl bg-white border border-amber-200/70 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-amber-800">{offer.badgeLabel}</span>
                          <span className="text-[11px] text-stone-500 tabular-nums">Valid till {offer.validUntil}</span>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-stone-900">{offer.title}</p>
                        <p className="mt-0.5 text-xs text-stone-600">{offer.description}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm font-semibold text-stone-900">{shop.activeOfferLabel}</p>
                )}
              </div>
            )}

            {/* Ratings & Customer Reviews */}
            <div className="space-y-4 pt-2 border-t border-stone-100">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-stone-900">Customer Reviews</h3>
                <div className="flex items-center gap-1.5 text-sm font-bold text-stone-900 tabular-nums">
                  <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                  <span>{shop.ratingCount > 0 ? shop.ratingAvg.toFixed(1) : 'New'}</span>
                  <span className="text-xs font-normal text-stone-500">
                    ({shop.ratingCount} {shop.ratingCount === 1 ? 'review' : 'reviews'})
                  </span>
                </div>
              </div>

              {/* Write a Review Form */}
              {user ? (
                <form onSubmit={handleReviewSubmit} className="rounded-2xl bg-stone-50 border border-stone-200 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-stone-800">Rate your visit</span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          aria-label={`Rate ${star} stars`}
                          className="p-1 min-h-[36px] min-w-[36px] flex items-center justify-center"
                        >
                          <Star
                            className={`w-5 h-5 ${
                              star <= rating ? 'fill-amber-500 text-amber-500' : 'text-stone-300'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    maxLength={VALIDATION_LIMITS.REVIEW_COMMENT_MAX}
                    rows={2}
                    placeholder="Share product quality, pricing, or service feedback..."
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-600"
                  />
                  {feedback && (
                    <p
                      className={`text-xs font-medium ${
                        feedback.type === 'success' ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {feedback.text}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50 min-h-[40px]"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {submitting ? 'Posting...' : 'Post Review'}
                  </button>
                </form>
              ) : (
                <div className="rounded-2xl bg-stone-50 border border-stone-200 p-4 flex items-center justify-between gap-3">
                  <p className="text-xs text-stone-600">Sign in to save this shop or leave a review.</p>
                  <button
                    type="button"
                    onClick={signIn}
                    className="rounded-xl bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-800 whitespace-nowrap shrink-0 min-h-[40px]"
                  >
                    Sign In
                  </button>
                </div>
              )}

              {/* Reviews List */}
              {loadingReviews ? (
                <p className="text-xs text-stone-500">Loading reviews...</p>
              ) : reviews.length > 0 ? (
                <div className="space-y-2.5">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="rounded-xl border border-stone-200/80 p-3.5 bg-white">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-stone-900">{rev.authorName}</span>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                          {rev.rating}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-stone-600 leading-relaxed">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-stone-500">No written reviews yet. Be the first to review after visiting!</p>
              )}
            </div>
          </div>
        </div>

        {/* Sticky Contact Bar */}
        <div className="p-4 bg-white border-t border-stone-200 grid grid-cols-2 gap-3 pb-safe">
          <a
            href={`tel:${formatPhoneForTel(shop.phone)}`}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm font-semibold text-stone-900 hover:bg-stone-50 transition-colors min-h-[48px]"
          >
            <Phone className="w-4 h-4 text-amber-700" />
            Call Shopkeeper
          </a>
          <a
            href={buildWhatsAppUrl(shop.whatsapp, shop.name)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors min-h-[48px]"
          >
            <MessageCircle className="w-4 h-4" />
            WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
};
