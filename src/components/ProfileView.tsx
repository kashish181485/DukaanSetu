import React, { useState } from 'react';
import { Bookmark, LogIn, LogOut, Shield, Store, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { requestShopkeeperAccess } from '../services/dukaanService';
import { ShopkeeperStatus, VALIDATION_LIMITS, type Category, type SavedShop, type Shop } from '../types/dukaansetu';
import { AdminDashboard } from './AdminDashboard';
import { ShopkeeperDashboard } from './ShopkeeperDashboard';

interface ProfileViewProps {
  categories: Category[];
  shops: Shop[];
  savedShops: SavedShop[];
  onOpenShopById: (shopId: string) => void;
  onDataChanged: () => Promise<void>;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  categories,
  shops,
  savedShops,
  onOpenShopById,
  onDataChanged,
}) => {
  const { user, profile, authLoading, isAdmin, isShopkeeper, signIn, signOutUser, refreshProfile } = useAuth();
  const [subTab, setSubTab] = useState<'account' | 'shopkeeper' | 'admin'>('account');
  const [businessName, setBusinessName] = useState('');
  const [businessPhone, setBusinessPhone] = useState('');
  const [submittingReq, setSubmittingReq] = useState(false);
  const [reqMsg, setReqMsg] = useState<string | null>(null);

  const handleRequestShopkeeper = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmittingReq(true);
    setReqMsg(null);
    try {
      await requestShopkeeperAccess(user.uid, businessName, businessPhone);
      await refreshProfile();
      setReqMsg('Application submitted! An Admin will review your Sangrur shopkeeper request.');
    } catch (err) {
      setReqMsg(err instanceof Error ? err.message : 'Unable to submit request.');
    } finally {
      setSubmittingReq(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-lg mx-auto rounded-3xl bg-white border border-stone-200 p-6 sm:p-8 text-center shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
          <Store className="w-6 h-6" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-stone-900">Sign in to DukaanSetu</h1>
        <p className="mt-2 text-sm text-stone-600 leading-relaxed">
          Save your favorite Sangrur shops, post visit reviews, or manage your own shop listing and local offers.
        </p>
        <button
          type="button"
          onClick={signIn}
          disabled={authLoading}
          className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-700 px-5 py-3 text-sm font-semibold text-white hover:bg-amber-800 transition-colors min-h-[48px] disabled:opacity-50"
        >
          <LogIn className="w-4 h-4" />
          {authLoading ? 'Signing in...' : 'Continue with Google'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Profile Summary Card */}
      <div className="rounded-2xl bg-white border border-stone-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-900 flex items-center justify-center font-display text-lg font-bold shrink-0">
            {(profile?.displayName || user.email || 'U')[0].toUpperCase()}
          </div>
          <div>
            <h1 className="font-display text-lg font-bold text-stone-900">
              {profile?.displayName || user.displayName || 'Sangrur Member'}
            </h1>
            <p className="text-xs text-stone-500">
              {user.email} · Role: <strong className="text-amber-800 capitalize">{profile?.role || 'customer'}</strong>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={signOutUser}
          disabled={authLoading}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 min-h-[40px] self-start sm:self-auto"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>

      {/* Role Navigation Switcher */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setSubTab('account')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap border min-h-[40px] ${
            subTab === 'account'
              ? 'bg-stone-900 text-white border-stone-900'
              : 'bg-white text-stone-700 border-stone-200'
          }`}
        >
          <Bookmark className="w-3.5 h-3.5" />
          Saved Shops &amp; Account
        </button>

        {isShopkeeper && (
          <button
            type="button"
            onClick={() => setSubTab('shopkeeper')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap border min-h-[40px] ${
              subTab === 'shopkeeper'
                ? 'bg-amber-700 text-white border-amber-700'
                : 'bg-white text-stone-700 border-stone-200'
            }`}
          >
            <Store className="w-3.5 h-3.5" />
            Shopkeeper Studio
          </button>
        )}

        {isAdmin && (
          <button
            type="button"
            onClick={() => setSubTab('admin')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap border min-h-[40px] ${
              subTab === 'admin'
                ? 'bg-amber-700 text-white border-amber-700'
                : 'bg-white text-stone-700 border-stone-200'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            Admin Console
          </button>
        )}
      </div>

      {/* Sub-tab Content */}
      {subTab === 'account' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Saved Shops */}
          <section className="rounded-2xl bg-white border border-stone-200 p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-stone-900">Saved Sangrur Shops</h2>
            {savedShops.length === 0 ? (
              <p className="text-xs text-stone-500">
                Bookmark any shop on Home or Explore to find its timings and contact details quickly.
              </p>
            ) : (
              <div className="divide-y divide-stone-100">
                {savedShops.map((saved) => {
                  const match = shops.find((s) => s.id === saved.shopId);
                  return (
                    <button
                      key={saved.shopId}
                      type="button"
                      onClick={() => onOpenShopById(saved.shopId)}
                      className="w-full py-3 flex items-center justify-between text-left hover:bg-stone-50 rounded-lg px-2 transition-colors min-h-[48px]"
                    >
                      <div>
                        <p className="text-sm font-semibold text-stone-900">{saved.shopName}</p>
                        <p className="text-xs text-stone-500">
                          {match ? `${match.categoryName} · ${match.locality}` : 'Sangrur Shop'}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-amber-800">View</span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Shopkeeper Registration Request for Customers */}
          {!isShopkeeper && (
            <section className="rounded-2xl bg-white border border-stone-200 p-5 space-y-4">
              <div className="flex items-start gap-2.5">
                <UserCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-display text-base font-bold text-stone-900">Own a Shop in Sangrur?</h2>
                  <p className="text-xs text-stone-600 mt-0.5">
                    Apply for a Shopkeeper account to manage your shop status, timings, and local offers.
                  </p>
                </div>
              </div>

              {profile?.shopkeeperStatus === ShopkeeperStatus.PENDING ? (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900">
                  Your shopkeeper request for <strong>{profile.businessName}</strong> is currently pending Admin approval.
                </div>
              ) : (
                <form onSubmit={handleRequestShopkeeper} className="space-y-3">
                  <input
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    maxLength={VALIDATION_LIMITS.BUSINESS_NAME_MAX}
                    placeholder="Your Shop / Business Name"
                    className="w-full h-11 rounded-xl border border-stone-300 px-3 text-sm"
                  />
                  <input
                    required
                    value={businessPhone}
                    onChange={(e) => setBusinessPhone(e.target.value)}
                    maxLength={VALIDATION_LIMITS.PHONE_MAX}
                    placeholder="Business Phone / WhatsApp (+91...)"
                    className="w-full h-11 rounded-xl border border-stone-300 px-3 text-sm"
                  />
                  {reqMsg && <p className="text-xs font-medium text-emerald-700">{reqMsg}</p>}
                  <button
                    type="submit"
                    disabled={submittingReq}
                    className="rounded-xl bg-stone-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-stone-800 min-h-[44px]"
                  >
                    {submittingReq ? 'Submitting...' : 'Apply as Sangrur Shopkeeper'}
                  </button>
                </form>
              )}
            </section>
          )}
        </div>
      )}

      {subTab === 'shopkeeper' && isShopkeeper && (
        <ShopkeeperDashboard categories={categories} onDataChanged={onDataChanged} />
      )}

      {subTab === 'admin' && isAdmin && <AdminDashboard onDataChanged={onDataChanged} />}
    </div>
  );
};
