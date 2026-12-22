import React from 'react';
import {
  CalendarClock,
  LayoutDashboard,
  LogOut,
  Moon,
  ReceiptText,
  Settings,
  Sun,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { ASSETS } from '../lib/constants';
import { NavView } from '../types';
import { SafeImage } from './SafeImage';

interface SidebarProps {
  activeView: NavView;
  onSelect: (view: NavView) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  userEmail: string;
  userName: string;
  onSignOut: () => void;
  pendingOrdersCount: number;
  todayBookingsCount: number;
}

const NAV_ITEMS: { id: NavView; label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders', icon: ReceiptText },
  { id: 'reservations', label: 'Reservations', icon: CalendarClock },
  { id: 'menu', label: 'Menu', icon: UtensilsCrossed },
  { id: 'customers', label: 'Guests', icon: Users },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelect,
  mobileOpen,
  onCloseMobile,
  darkMode,
  onToggleTheme,
  userEmail,
  userName,
  onSignOut,
  pendingOrdersCount,
  todayBookingsCount,
}) => {
  const navContent = (
    <div className="flex flex-col h-full bg-[#F6EEDF]/92 dark:bg-[#1B120C]/92 backdrop-blur-md border-r border-[#E5D4B3] dark:border-[#322217]">
      {/* Brand header */}
      <div className="h-16 px-6 flex items-center justify-between border-b border-[#E5D4B3] dark:border-[#322217] shrink-0">
        <button
          type="button"
          onClick={() => {
            onSelect('overview');
            onCloseMobile();
          }}
          className="font-display text-xl font-semibold tracking-tight text-[#26150B] dark:text-[#FFFDF8] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AC54] rounded-sm"
        >
          Star Annapurna
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-md text-[#6B5340] dark:text-[#C5B197] hover:bg-[#EDE1CB] dark:hover:bg-[#2A1C13] cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Nav links */}
      <nav aria-label="Primary navigation" className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          const count =
            item.id === 'orders'
              ? pendingOrdersCount
              : item.id === 'reservations'
                ? todayBookingsCount
                : 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelect(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AC54] ${
                active
                  ? 'bg-[#26150B] text-[#FFFDF8] dark:bg-[#D9AC54] dark:text-[#26150B]'
                  : 'text-[#4A3323] dark:text-[#D5C3AA] hover:bg-[#EBE0C9] dark:hover:bg-[#281B12]'
              }`}
            >
              <span className="inline-flex items-center gap-3">
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.85} />
                <span>{item.label}</span>
              </span>
              {count > 0 && (
                <span
                  className={`text-xs font-mono tabular-nums ${
                    active ? 'text-[#E9C878] dark:text-[#26150B]' : 'text-[#8C6A3E] dark:text-[#C5B197]'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom utilities & profile */}
      <div className="p-4 border-t border-[#E5D4B3] dark:border-[#322217] space-y-3 shrink-0">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] hover:bg-[#EBE0C9] dark:hover:bg-[#281B12] transition-colors cursor-pointer whitespace-nowrap"
          >
            {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{darkMode ? 'Light mode' : 'Dark mode'}</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-[#6B5340] dark:text-[#C5B197] hover:text-[#9B3B2E] dark:hover:text-[#FCA5A5] hover:bg-[#EBE0C9] dark:hover:bg-[#281B12] transition-colors cursor-pointer whitespace-nowrap"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>

        <div className="flex items-center gap-3 pt-2 border-t border-[#E5D4B3]/70 dark:border-[#322217]">
          <SafeImage
            src={ASSETS.adminAvatar}
            alt={userName}
            className="w-9 h-9 rounded-full object-cover shrink-0 border border-[#D4BE98] dark:border-[#4A3323]"
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#26150B] dark:text-[#F6EEDF] truncate">
              {userName}
            </p>
            <p className="text-[11px] text-[#6B5340] dark:text-[#B5A086] truncate">{userEmail}</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block lg:w-[252px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {navContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            className="fixed inset-0 bg-[#1A0E07]/55 backdrop-blur-[1px]"
            aria-label="Close menu backdrop"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-[264px] max-w-[82vw] h-full shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};
