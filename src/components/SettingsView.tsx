import React, { useEffect, useState } from 'react';
import { ExternalLink, Save, Trash2, UserPlus } from 'lucide-react';
import { AdminRole, AdminUserRecord, RestaurantSettings } from '../types';
import { STOREFRONT_URL } from '../lib/constants';

interface SettingsViewProps {
  settings: RestaurantSettings;
  admins: AdminUserRecord[];
  isOwner: boolean;
  onSaveSettings: (next: RestaurantSettings) => Promise<void>;
  onAddAdmin: (admin: AdminUserRecord) => Promise<void>;
  onRemoveAdmin: (uid: string) => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  admins,
  isOwner,
  onSaveSettings,
  onAddAdmin,
  onRemoveAdmin,
}) => {
  const [draft, setDraft] = useState<RestaurantSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  // Team access form
  const [newUid, setNewUid] = useState('');
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<AdminRole>('manager');
  const [teamBusy, setTeamBusy] = useState(false);
  const [teamError, setTeamError] = useState('');

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSubmitSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      await onSaveSettings(draft);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleAddTeamMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setTeamError('');
    if (!/^[a-zA-Z0-9_-]{4,128}$/.test(newUid.trim())) {
      setTeamError('Enter a valid Firebase Auth UID (letters, numbers, hyphen, or underscore).');
      return;
    }
    setTeamBusy(true);
    try {
      await onAddAdmin({
        uid: newUid.trim(),
        name: newName.trim(),
        email: newEmail.trim(),
        role: newRole,
      });
      setNewUid('');
      setNewName('');
      setNewEmail('');
      setNewRole('manager');
    } catch (err) {
      setTeamError(err instanceof Error ? err.message : 'Unable to add admin.');
    } finally {
      setTeamBusy(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <form
        onSubmit={handleSubmitSettings}
        className="bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#E5D4B3] dark:border-[#322217] rounded-xl divide-y divide-[#EDE1CB] dark:divide-[#2D1F15]"
      >
        {/* Brand & Contact */}
        <div className="p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#26150B] dark:text-[#FFFDF8]">
                Restaurant profile
              </h2>
              <p className="text-xs text-[#6B5340] dark:text-[#B5A086] mt-0.5">
                Shown on printed takeaway receipts and connected to the live storefront.
              </p>
            </div>
            <a
              href={STOREFRONT_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9A6B16] dark:text-[#E9C878] hover:underline whitespace-nowrap shrink-0"
            >
              Open storefront <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                Restaurant name
              </label>
              <input
                value={draft.restaurantName}
                onChange={(e) => setDraft({ ...draft, restaurantName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                Phone number
              </label>
              <input
                value={draft.phone}
                onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF] font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                Tagline
              </label>
              <input
                value={draft.tagline}
                onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                Address
              </label>
              <input
                value={draft.address}
                onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                Opening time
              </label>
              <input
                value={draft.openingTime}
                onChange={(e) => setDraft({ ...draft, openingTime: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                Closing time
              </label>
              <input
                value={draft.closingTime}
                onChange={(e) => setDraft({ ...draft, closingTime: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF]"
              />
            </div>
          </div>
        </div>

        {/* Billing & Service Switches */}
        <div className="p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#26150B] dark:text-[#FFFDF8]">
              Billing & service controls
            </h2>
            <p className="text-xs text-[#6B5340] dark:text-[#B5A086] mt-0.5">
              Applied to new takeaway orders logged in the panel.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                GST (%)
              </label>
              <input
                type="number"
                min={0}
                max={28}
                step={0.5}
                value={draft.gstPercent}
                onChange={(e) => setDraft({ ...draft, gstPercent: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm font-mono tabular-nums text-[#26150B] dark:text-[#F6EEDF]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                Hot-Seal Packaging Fee (INR)
              </label>
              <input
                type="number"
                min={0}
                max={500}
                value={draft.packagingFee}
                onChange={(e) => setDraft({ ...draft, packagingFee: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm font-mono tabular-nums text-[#26150B] dark:text-[#F6EEDF]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="inline-flex items-center gap-2.5 text-sm text-[#26150B] dark:text-[#F6EEDF] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.acceptingOrders}
                onChange={(e) => setDraft({ ...draft, acceptingOrders: e.target.checked })}
                className="accent-[#D9AC54] w-4 h-4"
              />
              Accepting takeaway orders
            </label>
            <label className="inline-flex items-center gap-2.5 text-sm text-[#26150B] dark:text-[#F6EEDF] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.acceptingReservations}
                onChange={(e) => setDraft({ ...draft, acceptingReservations: e.target.checked })}
                className="accent-[#D9AC54] w-4 h-4"
              />
              Accepting table reservations
            </label>
          </div>
        </div>

        {/* Seating Capacities */}
        <div className="p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#26150B] dark:text-[#FFFDF8]">
              Dining zone capacities
            </h2>
            <p className="text-xs text-[#6B5340] dark:text-[#B5A086] mt-0.5">
              Number of available tables per Star Annapurna seating zone.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Indoor AC', key: 'indoorAcTables' as const },
              { label: 'Family Booth', key: 'familyBoothTables' as const },
              { label: 'Private Dining', key: 'privateDiningTables' as const },
              { label: 'Window Table', key: 'windowTables' as const },
            ].map((field) => (
              <div key={field.key}>
                <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                  {field.label}
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={draft[field.key]}
                  onChange={(e) => setDraft({ ...draft, [field.key]: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm font-mono tabular-nums text-[#26150B] dark:text-[#F6EEDF]"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="px-6 py-4 flex items-center justify-between gap-4 bg-[#FAF4E8] dark:bg-[#241810] rounded-b-xl">
          <span className="text-xs text-[#15803D] dark:text-[#86EFAC] font-medium">
            {savedNotice ? 'Settings saved to database.' : ''}
          </span>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#26150B] hover:bg-[#3A2213] dark:bg-[#D9AC54] dark:hover:bg-[#E3BA68] text-[#FFFDF8] dark:text-[#26150B] text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      {/* Team Access */}
      <section className="bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#E5D4B3] dark:border-[#322217] rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-[#EDE1CB] dark:border-[#2D1F15]">
          <h2 className="font-display text-lg font-semibold text-[#26150B] dark:text-[#FFFDF8]">
            Team access
          </h2>
          <p className="text-xs text-[#6B5340] dark:text-[#B5A086] mt-0.5">
            Grant verified staff accounts access to this admin panel.
          </p>
        </div>

        <div className="divide-y divide-[#EDE1CB] dark:divide-[#2D1F15]">
          {admins.length === 0 ? (
            <p className="p-6 text-xs text-[#6B5340] dark:text-[#B5A086]">
              Only the primary owner account currently has access.
            </p>
          ) : (
            admins.map((adm) => (
              <div key={adm.uid} className="px-6 py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#26150B] dark:text-[#F6EEDF]">
                    {adm.name} ·{' '}
                    <span className="text-xs font-normal text-[#9A6B16] dark:text-[#E9C878] capitalize">
                      {adm.role}
                    </span>
                  </p>
                  <p className="text-xs text-[#6B5340] dark:text-[#B5A086] truncate">
                    {adm.email} · <span className="font-mono">{adm.uid}</span>
                  </p>
                </div>
                {isOwner && (
                  <button
                    type="button"
                    onClick={() => onRemoveAdmin(adm.uid)}
                    className="p-1.5 rounded-md text-[#6B5340] hover:text-[#9B3B2E] cursor-pointer"
                    title="Revoke access"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        {isOwner && (
          <form
            onSubmit={handleAddTeamMember}
            className="p-6 border-t border-[#EDE1CB] dark:border-[#2D1F15] bg-[#FAF4E8] dark:bg-[#241810] space-y-3"
          >
            <p className="text-xs font-semibold text-[#26150B] dark:text-[#FFFDF8]">
              Authorize staff member
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                required
                value={newUid}
                onChange={(e) => setNewUid(e.target.value)}
                placeholder="Firebase Auth UID"
                className="px-3 py-2 rounded-lg bg-[#FFFDF8] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-xs font-mono text-[#26150B] dark:text-[#F6EEDF]"
              />
              <input
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Full name"
                className="px-3 py-2 rounded-lg bg-[#FFFDF8] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-xs text-[#26150B] dark:text-[#F6EEDF]"
              />
              <input
                required
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Google email"
                className="px-3 py-2 rounded-lg bg-[#FFFDF8] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-xs text-[#26150B] dark:text-[#F6EEDF]"
              />
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as AdminRole)}
                className="px-3 py-2 rounded-lg bg-[#FFFDF8] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-xs text-[#26150B] dark:text-[#F6EEDF]"
              >
                <option value="manager">Manager</option>
                <option value="staff">Staff</option>
                <option value="owner">Owner</option>
              </select>
            </div>
            {teamError && (
              <p className="text-xs text-[#9B3B2E] dark:text-[#FCA5A5]">{teamError}</p>
            )}
            <button
              type="submit"
              disabled={teamBusy}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#26150B] hover:bg-[#3A2213] dark:bg-[#D9AC54] dark:text-[#26150B] text-[#FFFDF8] text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              <UserPlus className="w-3.5 h-3.5" />
              {teamBusy ? 'Adding...' : 'Add Admin'}
            </button>
          </form>
        )}
      </section>
    </div>
  );
};
