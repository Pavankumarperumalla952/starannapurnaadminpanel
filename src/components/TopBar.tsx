import React from 'react';
import { Menu, Plus, RefreshCw } from 'lucide-react';
import { NavView } from '../types';

interface TopBarProps {
  activeView: NavView;
  onOpenMobile: () => void;
  onRefresh: () => void;
  refreshing: boolean;
  onPrimaryAction?: () => void;
  primaryActionLabel?: string;
}

const VIEW_TITLES: Record<NavView, string> = {
  overview: 'Overview',
  orders: 'Takeaway Orders',
  reservations: 'Table Reservations',
  menu: 'Menu Catalog',
  customers: 'Guests Directory',
  settings: 'Restaurant Settings',
};

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onOpenMobile,
  onRefresh,
  refreshing,
  onPrimaryAction,
  primaryActionLabel,
}) => {
  return (
    <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 bg-[#FBF7F0]/86 dark:bg-[#140D08]/86 backdrop-blur-md border-b border-[#E5D4B3] dark:border-[#322217]">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobile}
          className="lg:hidden p-2 -ml-2 rounded-lg text-[#4A3323] dark:text-[#D5C3AA] hover:bg-[#F0E5D1] dark:hover:bg-[#241810] cursor-pointer"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline text-[#6B5340] dark:text-[#B5A086] whitespace-nowrap shrink-0">
            Star Annapurna
          </span>
          <span className="hidden sm:inline text-[#C5B197] dark:text-[#5C4534]" aria-hidden="true">
            /
          </span>
          <span className="font-semibold text-[#26150B] dark:text-[#FFFDF8] truncate">
            {VIEW_TITLES[activeView]}
          </span>
        </nav>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] hover:bg-[#F0E5D1] dark:hover:bg-[#241810] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
          title="Refresh data"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Refresh</span>
        </button>

        {onPrimaryAction && primaryActionLabel && (
          <button
            type="button"
            onClick={onPrimaryAction}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#26150B] hover:bg-[#3A2213] dark:bg-[#D9AC54] dark:hover:bg-[#E3BA68] text-[#FFFDF8] dark:text-[#26150B] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AC54]"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2.25} />
            <span>{primaryActionLabel}</span>
          </button>
        )}
      </div>
    </header>
  );
};
