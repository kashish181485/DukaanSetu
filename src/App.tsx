import React, { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { BottomNav } from './components/BottomNav';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExploreView } from './components/ExploreView';
import { HomeView } from './components/HomeView';
import { OffersView } from './components/OffersView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProfileView } from './components/ProfileView';
import { ShopDetailSheet } from './components/ShopDetailSheet';
import { TopHeader } from './components/TopHeader';
import { DEFAULT_CATEGORIES } from './lib/sangrurData';
import {
  fetchActiveCategories,
  fetchActiveOffers,
  fetchApprovedShops,
  fetchSavedShops,
  toggleSavedShop,
} from './services/dukaanService';
import { AppTab, type Category, type Offer, type SavedShop, type Shop } from './types/dukaansetu';

function DukaanSetuShell() {
  const { user, signIn } = useAuth();
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.HOME);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [shops, setShops] = useState<Shop[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  const [savedShops, setSavedShops] = useState<SavedShop[]>([]);
  const [selectedShop, setSelectedShop] = useState<Shop | null>(null);

  // Home Discovery Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedLocality, setSelectedLocality] = useState('All Sangrur');
  const [openOnly, setOpenOnly] = useState(false);

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  const loadMarketplaceData = useCallback(async () => {
    setLoading(true);
    try {
      const [catsData, shopsData, offersData] = await Promise.all([
        fetchActiveCategories(),
        fetchApprovedShops(),
        fetchActiveOffers(),
      ]);

      setCategories(catsData.length > 0 ? catsData : DEFAULT_CATEGORIES);
      setShops(shopsData);
      setOffers(offersData);
    } catch (err) {
      console.error('Failed to load Sangrur marketplace records:', err);
      setShops([]);
      setOffers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMarketplaceData();
  }, [loadMarketplaceData]);

  useEffect(() => {
    if (!user) {
      setSavedShops([]);
      return;
    }
    fetchSavedShops(user.uid)
      .then(setSavedShops)
      .catch(() => setSavedShops([]));
  }, [user?.uid]);

  const savedShopIds = new Set(savedShops.map((s) => s.shopId));

  const handleToggleSave = async (shop: Shop) => {
    if (!user) {
      await signIn();
      return;
    }
    const currentlySaved = savedShopIds.has(shop.id);
    const nowSaved = await toggleSavedShop(user.uid, shop, currentlySaved);
    setSavedShops((prev) =>
      nowSaved
        ? [...prev, { shopId: shop.id, shopName: shop.name }]
        : prev.filter((s) => s.shopId !== shop.id),
    );
  };

  const handleOpenShopById = (shopId: string) => {
    const found = shops.find((s) => s.id === shopId);
    if (found) setSelectedShop(found);
  };

  const handleShopRatingUpdated = (shopId: string, nextAvg: number, nextCount: number) => {
    setShops((prev) =>
      prev.map((s) => (s.id === shopId ? { ...s, ratingAvg: nextAvg, ratingCount: nextCount } : s)),
    );
    setSelectedShop((prev) =>
      prev && prev.id === shopId ? { ...prev, ratingAvg: nextAvg, ratingCount: nextCount } : prev,
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-stone-900">
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 pt-safe pb-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <TopHeader activeTab={activeTab} onSelectTab={setActiveTab} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-12">
        {loading && shops.length === 0 ? (
          <div className="py-16 text-center text-sm text-stone-500">
            Loading Sangrur shops...
          </div>
        ) : (
          <>
            {activeTab === AppTab.HOME && (
              <HomeView
                categories={categories}
                shops={shops}
                offers={offers}
                savedShopIds={savedShopIds}
                searchQuery={searchQuery}
                selectedCategory={selectedCategory}
                selectedLocality={selectedLocality}
                openOnly={openOnly}
                onSearchChange={setSearchQuery}
                onCategoryChange={setSelectedCategory}
                onLocalityChange={setSelectedLocality}
                onOpenOnlyChange={setOpenOnly}
                onSelectShop={setSelectedShop}
                onOpenShopById={handleOpenShopById}
                onToggleSave={handleToggleSave}
                onGoToExplore={() => setActiveTab(AppTab.EXPLORE)}
                onGoToOffers={() => setActiveTab(AppTab.OFFERS)}
              />
            )}

            {activeTab === AppTab.EXPLORE && (
              <ExploreView
                categories={categories}
                shops={shops}
                savedShopIds={savedShopIds}
                onSelectShop={setSelectedShop}
                onToggleSave={handleToggleSave}
              />
            )}

            {activeTab === AppTab.OFFERS && (
              <OffersView
                categories={categories}
                offers={offers}
                shops={shops}
                onOpenShopById={handleOpenShopById}
              />
            )}

            {activeTab === AppTab.PROFILE && (
              <ProfileView
                categories={categories}
                shops={shops}
                savedShops={savedShops}
                onOpenShopById={handleOpenShopById}
                onDataChanged={loadMarketplaceData}
              />
            )}
          </>
        )}
      </main>

      <footer className="hidden md:block border-t border-stone-200 bg-white py-5">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between text-xs text-stone-500">
          <span>DukaanSetu · Local Shop Discovery for Sangrur, Punjab</span>
          <span>Visit in-store · Call &amp; WhatsApp directly</span>
        </div>
      </footer>

      <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />
      <OfflineIndicator />

      <ShopDetailSheet
        shop={selectedShop}
        offers={offers}
        isSaved={selectedShop ? savedShopIds.has(selectedShop.id) : false}
        isLiveFirestore={true}
        onToggleSave={handleToggleSave}
        onShopRatingUpdated={handleShopRatingUpdated}
        onClose={() => setSelectedShop(null)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <DukaanSetuShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
