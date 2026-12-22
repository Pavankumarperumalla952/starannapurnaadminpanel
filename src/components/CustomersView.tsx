import React, { useMemo, useState } from 'react';
import { Download, Search, X } from 'lucide-react';
import { CustomerSummary, OrderRecord, ReservationRecord, SeatingZone } from '../types';
import { exportRowsToCsv, formatINR, formatShortDate } from '../lib/constants';
import { OrderStatusText, ReservationStatusText } from './StatusText';

interface CustomersViewProps {
  orders: OrderRecord[];
  reservations: ReservationRecord[];
}

export const CustomersView: React.FC<CustomersViewProps> = ({ orders, reservations }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'repeat' | 'high-value'>('all');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const customers = useMemo<CustomerSummary[]>(() => {
    const map = new Map<
      string,
      {
        name: string;
        phone: string;
        orders: OrderRecord[];
        reservations: ReservationRecord[];
        dishCounts: Record<string, number>;
        zoneCounts: Record<string, number>;
        lastVisitMs: number;
      }
    >();

    const normalizeKey = (phone: string, name: string) =>
      phone.replace(/\D/g, '').slice(-10) || name.trim().toLowerCase();

    for (const o of orders) {
      const key = normalizeKey(o.phone, o.customerName);
      if (!map.has(key)) {
        map.set(key, {
          name: o.customerName,
          phone: o.phone,
          orders: [],
          reservations: [],
          dishCounts: {},
          zoneCounts: {},
          lastVisitMs: 0,
        });
      }
      const entry = map.get(key)!;
      entry.orders.push(o);
      if (o.createdAtMs > entry.lastVisitMs) entry.lastVisitMs = o.createdAtMs;
      for (const it of o.items) {
        entry.dishCounts[it.name] = (entry.dishCounts[it.name] || 0) + it.quantity;
      }
    }

    for (const r of reservations) {
      const key = normalizeKey(r.phone, r.guestName);
      if (!map.has(key)) {
        map.set(key, {
          name: r.guestName,
          phone: r.phone,
          orders: [],
          reservations: [],
          dishCounts: {},
          zoneCounts: {},
          lastVisitMs: 0,
        });
      }
      const entry = map.get(key)!;
      entry.reservations.push(r);
      if (r.createdAtMs > entry.lastVisitMs) entry.lastVisitMs = r.createdAtMs;
      entry.zoneCounts[r.seating] = (entry.zoneCounts[r.seating] || 0) + 1;
      for (const it of r.preOrderItems) {
        entry.dishCounts[it.name] = (entry.dishCounts[it.name] || 0) + it.quantity;
      }
    }

    return Array.from(map.entries())
      .map(([key, e]) => {
        const activeOrders = e.orders.filter((o) => o.status !== 'Cancelled');
        const totalSpend =
          activeOrders.reduce((s, o) => s + o.total, 0) +
          e.reservations
            .filter((r) => r.status !== 'Cancelled')
            .reduce((s, r) => s + r.preOrderTotal, 0);
        const completedSpend = e.orders
          .filter((o) => o.status === 'Completed')
          .reduce((s, o) => s + o.total, 0);
        const favoriteDish =
          Object.entries(e.dishCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';
        const preferredSeating = (Object.entries(e.zoneCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ??
          null) as SeatingZone | null;

        return {
          key,
          name: e.name,
          phone: e.phone,
          ordersCount: e.orders.length,
          reservationsCount: e.reservations.length,
          completedSpend,
          totalSpend,
          cancelledCount:
            e.orders.filter((o) => o.status === 'Cancelled').length +
            e.reservations.filter((r) => r.status === 'Cancelled').length,
          lastVisitMs: e.lastVisitMs,
          lastVisitLabel: formatShortDate(e.lastVisitMs),
          favoriteDish,
          preferredSeating,
          orders: e.orders,
          reservations: e.reservations,
        };
      })
      .sort((a, b) => b.totalSpend - a.totalSpend);
  }, [orders, reservations]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customers.filter((c) => {
      if (filterMode === 'repeat' && c.ordersCount + c.reservationsCount < 2) return false;
      if (filterMode === 'high-value' && c.totalSpend < 1200) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.favoriteDish.toLowerCase().includes(q)
      );
    });
  }, [customers, filterMode, searchQuery]);

  const selected = customers.find((c) => c.key === selectedKey) ?? null;

  const handleExport = () => {
    exportRowsToCsv(
      'star-annapurna-guests.csv',
      ['Guest', 'Phone', 'Orders', 'Reservations', 'Lifetime Spend', 'Favorite Dish', 'Preferred Zone'],
      filtered.map((c) => [
        c.name,
        c.phone,
        c.ordersCount,
        c.reservationsCount,
        c.totalSpend,
        c.favoriteDish,
        c.preferredSeating ?? '—',
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#EFE3CE] dark:bg-[#241810] w-fit">
          {[
            { id: 'all', label: `All (${customers.length})` },
            { id: 'repeat', label: 'Repeat Guests' },
            { id: 'high-value', label: 'High Value (₹1,200+)' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id as 'all' | 'repeat' | 'high-value')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                filterMode === tab.id
                  ? 'bg-[#FFFDF8] dark:bg-[#3A271B] text-[#26150B] dark:text-[#FFFDF8] shadow-xs'
                  : 'text-[#6B5340] dark:text-[#C5B197]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 sm:w-64 sm:flex-none">
            <Search className="w-4 h-4 text-[#8C735B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search guest, phone, or dish"
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#E5D4B3] dark:border-[#3A271B] text-xs text-[#26150B] dark:text-[#F6EEDF]"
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

      <div className="bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#E5D4B3] dark:border-[#322217] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5D4B3] dark:border-[#322217] bg-[#FAF4E8] dark:bg-[#241810] text-xs font-medium text-[#6B5340] dark:text-[#B5A086]">
                <th className="py-3 px-5 whitespace-nowrap">Guest</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Orders</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Bookings</th>
                <th className="py-3 px-4 whitespace-nowrap">Favorite dish</th>
                <th className="py-3 px-4 whitespace-nowrap">Preferred zone</th>
                <th className="py-3 px-5 text-right whitespace-nowrap">Total spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE1CB] dark:divide-[#2D1F15] text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 px-5 text-center text-sm text-[#6B5340] dark:text-[#C5B197]">
                    Guest profiles populate automatically from takeaway orders and table reservations.
                  </td>
                </tr>
              ) : (
                filtered.map((guest) => (
                  <tr
                    key={guest.key}
                    onClick={() => setSelectedKey(guest.key)}
                    className="hover:bg-[#FAF4E8] dark:hover:bg-[#251911] transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <p className="font-medium text-[#26150B] dark:text-[#F6EEDF]">{guest.name}</p>
                      <p className="text-xs font-mono text-[#6B5340] dark:text-[#B5A086] tabular-nums">
                        {guest.phone}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-sm tabular-nums text-[#26150B] dark:text-[#F6EEDF]">
                      {guest.ordersCount}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-sm tabular-nums text-[#26150B] dark:text-[#F6EEDF]">
                      {guest.reservationsCount}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#4A3323] dark:text-[#D5C3AA] max-w-[220px] truncate">
                      {guest.favoriteDish}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#4A3323] dark:text-[#D5C3AA] whitespace-nowrap">
                      {guest.preferredSeating ?? '—'}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono text-sm font-semibold text-[#26150B] dark:text-[#FFFDF8] whitespace-nowrap tabular-nums">
                      {formatINR(guest.totalSpend)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Guest history drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            className="fixed inset-0 bg-[#1A0E07]/50"
            aria-label="Close guest details"
            onClick={() => setSelectedKey(null)}
          />
          <div className="relative z-10 w-full max-w-md bg-[#FFFDF8] dark:bg-[#1E140E] border-l border-[#E5D4B3] dark:border-[#322217] h-full flex flex-col shadow-2xl">
            <div className="px-6 py-4 border-b border-[#E5D4B3] dark:border-[#322217] flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#26150B] dark:text-[#FFFDF8]">
                  {selected.name}
                </h3>
                <p className="text-xs font-mono text-[#6B5340] dark:text-[#B5A086] tabular-nums">
                  {selected.phone} · Spend {formatINR(selected.totalSpend)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedKey(null)}
                className="p-2 rounded-lg text-[#6B5340] hover:bg-[#F6EEDF] dark:hover:bg-[#2A1C13] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div>
                <p className="text-xs font-medium text-[#6B5340] dark:text-[#B5A086] mb-3">
                  Takeaway orders ({selected.orders.length})
                </p>
                {selected.orders.length === 0 ? (
                  <p className="text-xs text-[#8C735B]">No takeaway orders yet.</p>
                ) : (
                  <div className="space-y-3">
                    {selected.orders.map((o) => (
                      <div
                        key={o.orderId}
                        className="p-3.5 rounded-lg bg-[#FAF4E8] dark:bg-[#261A12] border border-[#EDE1CB] dark:border-[#322217]"
                      >
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-mono font-semibold text-[#26150B] dark:text-[#FFFDF8]">
                            {o.orderId}
                          </span>
                          <OrderStatusText status={o.status} />
                        </div>
                        <p className="text-xs text-[#6B5340] dark:text-[#C5B197] tabular-nums">
                          {o.createdAtLabel} · {formatINR(o.total)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-[#EDE1CB] dark:border-[#2D1F15]">
                <p className="text-xs font-medium text-[#6B5340] dark:text-[#B5A086] mb-3">
                  Table reservations ({selected.reservations.length})
                </p>
                {selected.reservations.length === 0 ? (
                  <p className="text-xs text-[#8C735B]">No dine-in reservations yet.</p>
                ) : (
                  <div className="space-y-3">
                    {selected.reservations.map((r) => (
                      <div
                        key={r.reservationId}
                        className="p-3.5 rounded-lg bg-[#FAF4E8] dark:bg-[#261A12] border border-[#EDE1CB] dark:border-[#322217]"
                      >
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-mono font-semibold text-[#26150B] dark:text-[#FFFDF8]">
                            {r.reservationId}
                          </span>
                          <ReservationStatusText status={r.status} />
                        </div>
                        <p className="text-xs text-[#6B5340] dark:text-[#C5B197] tabular-nums">
                          {r.date} · {r.timeSlot} · {r.guests} guests · {r.seating}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
