import React, { useMemo, useState } from 'react';
import { Download, Search, Trash2, X } from 'lucide-react';
import {
  ReservationRecord,
  ReservationStatus,
  RestaurantSettings,
  SeatingZone,
} from '../types';
import {
  exportRowsToCsv,
  formatINR,
  getTodayISO,
  RESERVATION_STATUSES,
  SEATING_ZONES,
  TIME_SLOTS,
} from '../lib/constants';
import { ReservationStatusText } from './StatusText';

interface ReservationsViewProps {
  reservations: ReservationRecord[];
  settings: RestaurantSettings;
  showCreateModal: boolean;
  onCloseCreateModal: () => void;
  onCreateReservation: (input: {
    guestName: string;
    phone: string;
    date: string;
    timeSlot: string;
    guests: number;
    seating: SeatingZone;
    notes: string;
    preOrderItems: [];
  }) => Promise<void>;
  onUpdateReservation: (
    reservationId: string,
    updates: Partial<{
      status: ReservationStatus;
      seating: SeatingZone;
      timeSlot: string;
      date: string;
      guests: number;
      notes: string;
      cancellationReason: string;
    }>
  ) => Promise<void>;
  onDeleteReservation: (reservationId: string) => Promise<void>;
}

export const ReservationsView: React.FC<ReservationsViewProps> = ({
  reservations,
  settings,
  showCreateModal,
  onCloseCreateModal,
  onCreateReservation,
  onUpdateReservation,
  onDeleteReservation,
}) => {
  const [zoneFilter, setZoneFilter] = useState<'All' | SeatingZone>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | ReservationStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Create form state
  const [guestName, setGuestName] = useState('');
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [timeSlot, setTimeSlot] = useState('7:30 PM');
  const [guests, setGuests] = useState(4);
  const [seating, setSeating] = useState<SeatingZone>('Family Booth');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const zoneCapacities: Record<SeatingZone, number> = {
    'Indoor AC': settings.indoorAcTables,
    'Family Booth': settings.familyBoothTables,
    'Private Dining': settings.privateDiningTables,
    'Window Table': settings.windowTables,
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reservations.filter((r) => {
      if (zoneFilter !== 'All' && r.seating !== zoneFilter) return false;
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.reservationId.toLowerCase().includes(q) ||
        r.guestName.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q)
      );
    });
  }, [reservations, zoneFilter, statusFilter, searchQuery]);

  const selected = useMemo(
    () => reservations.find((r) => r.reservationId === selectedId) ?? null,
    [reservations, selectedId]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (guestName.trim().length < 2) {
      setFormError('Enter guest name.');
      return;
    }
    if (phone.trim().length < 6) {
      setFormError('Enter a valid phone number.');
      return;
    }
    setBusy(true);
    try {
      await onCreateReservation({
        guestName,
        phone,
        date,
        timeSlot,
        guests,
        seating,
        notes,
        preOrderItems: [],
      });
      setGuestName('');
      setPhone('');
      setNotes('');
      setGuests(4);
      onCloseCreateModal();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save reservation.');
    } finally {
      setBusy(false);
    }
  };

  const handleExport = () => {
    exportRowsToCsv(
      'star-annapurna-reservations.csv',
      ['Booking ID', 'Guest', 'Phone', 'Date', 'Time', 'Guests', 'Seating', 'Status', 'Cancellation Reason', 'Pre-Order Total'],
      filtered.map((r) => [
        r.reservationId,
        r.guestName,
        r.phone,
        r.date,
        r.timeSlot,
        r.guests,
        r.seating,
        r.status,
        r.cancellationReason || '',
        r.preOrderTotal,
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Dining zone overview strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#E5D4B3] dark:border-[#322217] rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-[#E5D4B3] dark:divide-[#322217]">
        {SEATING_ZONES.map((zone) => {
          const active = reservations.filter(
            (r) => r.seating === zone && (r.status === 'Confirmed' || r.status === 'Seated')
          );
          const totalGuests = active.reduce((s, r) => s + r.guests, 0);
          const isSelected = zoneFilter === zone;
          return (
            <button
              key={zone}
              type="button"
              onClick={() => setZoneFilter(isSelected ? 'All' : zone)}
              className={`p-5 text-left transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#FAF2E1] dark:bg-[#2A1C12]'
                  : 'hover:bg-[#FAF6EE] dark:hover:bg-[#241810]'
              }`}
            >
              <p className="text-xs font-medium text-[#6B5340] dark:text-[#B5A086]">{zone}</p>
              <p className="mt-1.5 font-mono text-xl font-semibold text-[#26150B] dark:text-[#FFFDF8] tabular-nums">
                {active.length}
                <span className="text-sm font-normal text-[#8C735B] dark:text-[#A99276]">
                  /{zoneCapacities[zone]} tables
                </span>
              </p>
              <p className="mt-1 text-xs text-[#6B5340] dark:text-[#B5A086] tabular-nums">
                {totalGuests} guests booked
              </p>
            </button>
          );
        })}
      </section>

      {/* Filter bar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#EFE3CE] dark:bg-[#241810] w-fit">
          {(['All', ...RESERVATION_STATUSES] as const).map((tab) => {
            const active = statusFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#FFFDF8] dark:bg-[#3A271B] text-[#26150B] dark:text-[#FFFDF8] shadow-xs'
                    : 'text-[#6B5340] dark:text-[#C5B197] hover:text-[#26150B] dark:hover:text-[#FFFDF8]'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 sm:w-64 sm:flex-none">
            <Search className="w-4 h-4 text-[#8C735B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID, guest or phone"
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#E5D4B3] dark:border-[#3A271B] text-xs text-[#26150B] dark:text-[#F6EEDF] placeholder:text-[#8C735B] focus:outline-none focus:ring-2 focus:ring-[#D9AC54]"
            />
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D4BE98] dark:border-[#4A3323] text-xs font-medium text-[#26150B] dark:text-[#F6EEDF] hover:bg-[#F6EEDF] dark:hover:bg-[#241810] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Reservations table */}
      <div className="bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#E5D4B3] dark:border-[#322217] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5D4B3] dark:border-[#322217] bg-[#FAF4E8] dark:bg-[#241810] text-xs font-medium text-[#6B5340] dark:text-[#B5A086]">
                <th className="py-3 px-5 whitespace-nowrap">Booking</th>
                <th className="py-3 px-4 whitespace-nowrap">Guest</th>
                <th className="py-3 px-4 whitespace-nowrap">Date & Slot</th>
                <th className="py-3 px-4 whitespace-nowrap">Zone</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Guests</th>
                <th className="py-3 px-4 whitespace-nowrap">Pre-order</th>
                <th className="py-3 px-5 whitespace-nowrap">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE1CB] dark:divide-[#2D1F15] text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 px-5 text-center text-sm text-[#6B5340] dark:text-[#C5B197]">
                    No reservations match your filter criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((res) => (
                  <tr
                    key={res.reservationId}
                    onClick={() => setSelectedId(res.reservationId)}
                    className="hover:bg-[#FAF4E8] dark:hover:bg-[#251911] transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <span className="font-mono text-xs font-semibold text-[#26150B] dark:text-[#FFFDF8]">
                        {res.reservationId}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="text-sm font-medium text-[#26150B] dark:text-[#F6EEDF]">
                        {res.guestName}
                      </p>
                      <p className="text-xs font-mono text-[#6B5340] dark:text-[#B5A086] tabular-nums">
                        {res.phone}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs text-[#4A3323] dark:text-[#D5C3AA] tabular-nums">
                      {res.date} · {res.timeSlot}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs text-[#4A3323] dark:text-[#D5C3AA]">
                      {res.seating}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-sm text-[#26150B] dark:text-[#FFFDF8] whitespace-nowrap tabular-nums">
                      {res.guests}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs font-mono text-[#6B5340] dark:text-[#C5B197] tabular-nums">
                      {res.preOrderItems.length > 0 ? formatINR(res.preOrderTotal) : 'None'}
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <ReservationStatusText status={res.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            className="fixed inset-0 bg-[#1A0E07]/50"
            aria-label="Close reservation drawer"
            onClick={() => setSelectedId(null)}
          />
          <div className="relative z-10 w-full max-w-md bg-[#FFFDF8] dark:bg-[#1E140E] border-l border-[#E5D4B3] dark:border-[#322217] h-full flex flex-col shadow-2xl">
            <div className="px-6 py-4 border-b border-[#E5D4B3] dark:border-[#322217] flex items-center justify-between">
              <div>
                <p className="font-mono text-sm font-semibold text-[#26150B] dark:text-[#FFFDF8]">
                  {selected.reservationId}
                </p>
                <p className="text-xs text-[#6B5340] dark:text-[#B5A086] tabular-nums">
                  {selected.date} · {selected.timeSlot}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="p-2 rounded-lg text-[#6B5340] hover:bg-[#F6EEDF] dark:hover:bg-[#2A1C13] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div>
                <p className="text-xs text-[#6B5340] dark:text-[#B5A086] mb-1">Primary guest</p>
                <p className="text-base font-semibold text-[#26150B] dark:text-[#FFFDF8]">
                  {selected.guestName}
                </p>
                <p className="text-xs font-mono text-[#6B5340] dark:text-[#C5B197] mt-0.5 tabular-nums">
                  {selected.phone} · Party of {selected.guests}
                </p>
                {selected.notes && (
                  <p className="mt-3 p-3 rounded-lg bg-[#FAF4E8] dark:bg-[#261A12] text-xs text-[#4A3323] dark:text-[#D5C3AA]">
                    Note: {selected.notes}
                  </p>
                )}
                {selected.status === 'Cancelled' && (
                  <div className="mt-3 p-3 rounded-lg bg-[#9B3B2E]/10 border border-[#9B3B2E]/25 text-xs text-[#7F2A20] dark:text-[#FCA5A5]">
                    <p className="font-semibold">Reservation cancelled</p>
                    <p className="mt-1">
                      Reason: {selected.cancellationReason || 'No reason provided'}
                    </p>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-[#EDE1CB] dark:border-[#2D1F15] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#6B5340] dark:text-[#B5A086]">
                    Reservation status
                  </span>
                  <ReservationStatusText status={selected.status} />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {RESERVATION_STATUSES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() =>
                        onUpdateReservation(selected.reservationId, {
                          status: st,
                          cancellationReason: st === 'Cancelled' ? 'Cancelled by staff' : '',
                        })
                      }
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                        selected.status === st
                          ? 'bg-[#26150B] text-[#FFFDF8] dark:bg-[#D9AC54] dark:text-[#26150B]'
                          : 'border border-[#D4BE98] dark:border-[#4A3323] text-[#4A3323] dark:text-[#D5C3AA] hover:bg-[#F6EEDF] dark:hover:bg-[#281B12]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-[#EDE1CB] dark:border-[#2D1F15]">
                <label className="block text-xs font-medium text-[#6B5340] dark:text-[#B5A086] mb-1.5">
                  Assigned seating zone
                </label>
                <select
                  value={selected.seating}
                  onChange={(e) =>
                    onUpdateReservation(selected.reservationId, {
                      seating: e.target.value as SeatingZone,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF]"
                >
                  {SEATING_ZONES.map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-4 border-t border-[#EDE1CB] dark:border-[#2D1F15]">
                <p className="text-xs font-medium text-[#6B5340] dark:text-[#B5A086] mb-2.5">
                  Pre-ordered dishes
                </p>
                {selected.preOrderItems.length === 0 ? (
                  <p className="text-xs text-[#8C735B] dark:text-[#A99276]">
                    No dishes pre-ordered for this table.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selected.preOrderItems.map((it, i) => (
                      <div key={`${it.name}-${i}`} className="flex justify-between text-xs">
                        <span className="text-[#26150B] dark:text-[#F6EEDF]">
                          <span className="font-mono text-[#8C735B] mr-1.5 tabular-nums">{it.quantity}×</span>
                          {it.name}
                        </span>
                        <span className="font-mono tabular-nums">{formatINR(it.price * it.quantity)}</span>
                      </div>
                    ))}
                    <div className="pt-2 border-t border-[#EDE1CB] dark:border-[#2D1F15] flex justify-between text-sm font-semibold">
                      <span>Pre-order total</span>
                      <span className="font-mono tabular-nums">{formatINR(selected.preOrderTotal)}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#E5D4B3] dark:border-[#322217] flex justify-end">
              {confirmDeleteId === selected.reservationId ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await onDeleteReservation(selected.reservationId);
                      setConfirmDeleteId(null);
                      setSelectedId(null);
                    }}
                    className="px-3 py-1.5 rounded-md bg-[#9B3B2E] text-white text-xs font-semibold cursor-pointer"
                  >
                    Delete permanently
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="text-xs text-[#6B5340] dark:text-[#C5B197] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(selected.reservationId)}
                  className="inline-flex items-center gap-1.5 text-xs text-[#6B5340] dark:text-[#C5B197] hover:text-[#9B3B2E] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete booking
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create Reservation Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            className="fixed inset-0 bg-[#1A0E07]/55"
            aria-label="Close modal"
            onClick={onCloseCreateModal}
          />
          <form
            onSubmit={handleSubmit}
            className="relative z-10 w-full max-w-lg bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#E5D4B3] dark:border-[#322217] rounded-xl overflow-hidden shadow-2xl"
          >
            <div className="px-6 py-4 border-b border-[#E5D4B3] dark:border-[#322217] flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[#26150B] dark:text-[#FFFDF8]">
                New Table Reservation
              </h2>
              <button
                type="button"
                onClick={onCloseCreateModal}
                className="p-1.5 rounded-lg text-[#6B5340] hover:bg-[#F6EEDF] dark:hover:bg-[#2A1C13] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                    Guest name
                  </label>
                  <input
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="e.g. Padma Rao"
                    className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                    Phone number
                  </label>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 94401 77823"
                    className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                    Time slot
                  </label>
                  <select
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF]"
                  >
                    {TIME_SLOTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                    Party size
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={guests}
                    onChange={(e) => setGuests(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF] font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                    Seating zone
                  </label>
                  <select
                    value={seating}
                    onChange={(e) => setSeating(e.target.value as SeatingZone)}
                    className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF]"
                  >
                    {SEATING_ZONES.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                  Occasion / dietary note
                </label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Birthday dinner, window seat preferred..."
                  className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF]"
                />
              </div>
              {formError && (
                <p role="alert" className="text-xs font-medium text-[#9B3B2E] dark:text-[#FCA5A5]">
                  {formError}
                </p>
              )}
            </div>

            <div className="px-6 py-4 border-t border-[#E5D4B3] dark:border-[#322217] flex justify-end gap-3">
              <button
                type="button"
                onClick={onCloseCreateModal}
                className="px-4 py-2 rounded-lg text-xs font-medium text-[#6B5340] dark:text-[#C5B197] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2 rounded-lg bg-[#26150B] hover:bg-[#3A2213] dark:bg-[#D9AC54] dark:hover:bg-[#E3BA68] text-[#FFFDF8] dark:text-[#26150B] text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Saving...' : 'Confirm Reservation'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
