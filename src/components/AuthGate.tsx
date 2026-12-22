import React from 'react';
import { ArrowRight, Lock, LogOut, ShieldAlert } from 'lucide-react';
import { ASSETS, STOREFRONT_URL } from '../lib/constants';
import { SafeImage } from './SafeImage';

interface AuthGateProps {
  mode: 'sign-in' | 'unauthorized';
  loading: boolean;
  error: string;
  userEmail?: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  mode,
  loading,
  error,
  userEmail,
  onSignIn,
  onSignOut,
}) => {
  return (
    <div className="relative min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#FBF7F0] dark:bg-[#140D08]">
      {/* Mobile / subtle global background photo */}
      <img
        src={ASSETS.loginHero}
        alt=""
        aria-hidden="true"
        className="lg:hidden fixed inset-0 w-full h-full object-cover object-center pointer-events-none select-none z-0"
      />
      <div
        aria-hidden="true"
        className="lg:hidden fixed inset-0 bg-[#FBF7F0]/84 dark:bg-[#140D08]/86 pointer-events-none z-0"
      />

      {/* Left atmospheric dining panel */}
      <div className="relative z-10 hidden lg:block lg:col-span-7 overflow-hidden bg-[#26150B]">
        <SafeImage
          src={ASSETS.loginHero}
          alt="Star Annapurna dining hall interior with woven ceiling, warm chandeliers, and wooden booths"
          className="absolute inset-0 w-full h-full object-cover"
          fallbackLabel="Star Annapurna Dining Room"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#1A0E07]/90 via-[#1A0E07]/45 to-[#1A0E07]/30"
          aria-hidden="true"
        />
        <div className="relative z-10 h-full flex flex-col justify-between p-12 text-[#F6EEDF]">
          <div>
            <p className="font-display text-2xl font-semibold tracking-tight text-[#FFFDF8]">
              Star Annapurna
            </p>
            <p className="text-sm text-[#E9C878] mt-1">
              Indian Multi-Cuisine Restaurant · Parvathipuram
            </p>
          </div>

          <div className="max-w-lg">
            <h1 className="font-display text-4xl xl:text-5xl font-semibold leading-tight text-[#FFFDF8] [text-wrap:balance]">
              Kitchen, dining room, and menu operations in one calm workspace.
            </h1>
            <p className="mt-4 text-sm text-[#F6EEDF]/80 leading-relaxed">
              Manage live takeaway orders, evening table reservations across all four seating zones,
              the 77-dish menu catalog, and daily GST billing settings.
            </p>
            <div className="mt-8 pt-6 border-t border-[#F6EEDF]/15 flex items-center gap-6 text-xs text-[#F6EEDF]/80 tabular-nums">
              <span>Open Daily · 11:30 AM – 11:00 PM</span>
              <span aria-hidden="true">·</span>
              <span>086939 35656</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right auth card */}
      <div className="relative z-10 lg:col-span-5 flex items-center justify-center p-6 sm:p-10 lg:p-12">
        <div className="w-full max-w-sm lg:bg-transparent bg-[#FFFDF8]/92 dark:bg-[#1E140E]/92 backdrop-blur-sm lg:backdrop-blur-none p-7 lg:p-0 rounded-xl lg:rounded-none border border-[#E5D4B3] dark:border-[#322217] lg:border-0">
          <div className="lg:hidden mb-8">
            <p className="font-display text-2xl font-semibold text-[#2B190E] dark:text-[#F6EEDF]">
              Star Annapurna
            </p>
            <p className="text-xs text-[#6B5340] dark:text-[#C5B197] mt-1">
              Admin Operations Panel
            </p>
          </div>

          {mode === 'sign-in' ? (
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-[#9A6B16] dark:text-[#E9C878] mb-3">
                <Lock className="w-3.5 h-3.5" strokeWidth={2} />
                <span>Staff Access</span>
              </div>
              <h2 className="font-display text-3xl font-semibold text-[#2B190E] dark:text-[#F6EEDF] [text-wrap:balance]">
                Sign in to Admin Panel
              </h2>
              <p className="mt-2 text-sm text-[#6B5340] dark:text-[#C5B197] leading-relaxed">
                Continue with your authorized Google account to manage orders, reservations, and menu
                pricing for Star Annapurna.
              </p>

              {error && (
                <p
                  role="alert"
                  className="mt-5 p-3 rounded-lg bg-[#9B3B2E]/10 border border-[#9B3B2E]/25 text-xs text-[#9B3B2E] dark:text-[#FCA5A5]"
                >
                  {error}
                </p>
              )}

              <button
                type="button"
                disabled={loading}
                onClick={onSignIn}
                className="mt-7 w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-lg bg-[#26150B] hover:bg-[#3A2213] dark:bg-[#D9AC54] dark:hover:bg-[#E3BA68] text-[#FFFDF8] dark:text-[#26150B] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AC54] focus-visible:ring-offset-2"
              >
                <span>{loading ? 'Signing in...' : 'Continue with Google'}</span>
                {!loading && <ArrowRight className="w-4 h-4" strokeWidth={2} />}
              </button>

              <div className="mt-8 pt-6 border-t border-[#E5D4B3] dark:border-[#3A271B] flex items-center justify-between text-xs text-[#6B5340] dark:text-[#C5B197]">
                <span>Storefront</span>
                <a
                  href={STOREFRONT_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-[#2B190E] dark:text-[#E9C878] hover:underline"
                >
                  starannapurna.vercel.app
                </a>
              </div>
            </div>
          ) : (
            <div>
              <ShieldAlert className="w-8 h-8 text-[#9B3B2E] dark:text-[#FCA5A5] mb-4" strokeWidth={1.75} />
              <h2 className="font-display text-2xl font-semibold text-[#2B190E] dark:text-[#F6EEDF]">
                Admin access required
              </h2>
              <p className="mt-2 text-sm text-[#6B5340] dark:text-[#C5B197] leading-relaxed">
                Signed in as{' '}
                <span className="font-medium text-[#2B190E] dark:text-[#F6EEDF]">{userEmail}</span>.
                This account is not yet authorized to manage Star Annapurna records.
              </p>
              <p className="mt-3 text-xs text-[#6B5340] dark:text-[#C5B197] leading-relaxed">
                Ask the restaurant owner to add your account UID under Settings → Team Access.
              </p>
              <button
                type="button"
                onClick={onSignOut}
                className="mt-6 w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border border-[#D4BE98] dark:border-[#4A3323] text-sm font-medium text-[#2B190E] dark:text-[#F6EEDF] hover:bg-[#F6EEDF] dark:hover:bg-[#23170F] transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Sign out and switch account
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
