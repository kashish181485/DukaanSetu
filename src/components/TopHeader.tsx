import React from 'react';
import { MapPin, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AppTab } from '../types/dukaansetu';
import { PWAInstallButton } from './PWAInstallButton';

interface TopHeaderProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({ activeTab, onSelectTab }) => {
  const { user, profile } = useAuth();

  const navItems: { id: AppTab; label: string }[] = [
    { id: AppTab.HOME, label: 'Home' },
    { id: AppTab.EXPLORE, label: 'Explore' },
    { id: AppTab.OFFERS, label: 'Offers' },
    { id: AppTab.PROFILE, label: 'Profile' },
  ];

  return (
    <header className="sticky top-0 z-30 pt-safe bg-white/95 backdrop-blur-md border-b border-stone-200/90">
      <div className="max-w-6xl mx-auto h-14 px-4 sm:px-6 flex items-center justify-between gap-4">
        {/* Brand + Selected City (Sangrur) */}
        <button
          type="button"
          onClick={() => onSelectTab(AppTab.HOME)}
          className="flex items-center gap-2.5 text-left shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 rounded-lg"
        >
          <img
            src="/icon.svg"
            alt="DukaanSetu logo"
            className="w-8 h-8 rounded-lg shrink-0"
          />
          <div className="flex items-baseline gap-2">
            <span className="font-display text-lg font-bold tracking-tight text-stone-900 whitespace-nowrap">
              DukaanSetu
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800 whitespace-nowrap">
              <MapPin className="w-3 h-3 text-amber-700 shrink-0" />
              Sangrur
            </span>
          </div>
        </button>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                  active
                    ? 'text-amber-800 border-amber-700 font-semibold'
                    : 'text-stone-600 border-transparent hover:text-stone-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right Actions: Install PWA + Account */}
        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton />
          <button
            type="button"
            onClick={() => onSelectTab(AppTab.PROFILE)}
            aria-label={user ? 'Open profile' : 'Sign in or open profile'}
            className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-100 transition-colors min-h-[40px] whitespace-nowrap shrink-0"
          >
            <User className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span className="max-w-[96px] truncate">
              {user ? profile?.displayName?.split(' ')[0] || 'Account' : 'Sign In'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
