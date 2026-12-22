import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Bell, Check } from 'lucide-react';
import {
  AdminNotificationRecord,
  MenuItem,
  NavView,
  OrderRecord,
  OrderStatus,
  ReservationRecord,
  RestaurantSettings,
} from '../types';
import { formatINR, getTodayISO, SEATING_ZONES } from '../lib/constants';
import { OrderStatusText, ReservationStatusText } from './StatusText';

interface OverviewViewProps {
  orders: OrderRecord[];
  reservations: ReservationRecord[];
  notifications: AdminNotificationRecord[];
  menuItems: MenuItem[];
  categoriesCount: number;
  settings: RestaurantSettings;
  darkMode: boolean;
  onNavigate: (view: NavView) => void;
  onAdvanceOrder: (orderId: string, nextStatus: OrderStatus) => void;
  onSeatReservation: (reservationId: string) => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  orders,
  reservations,
  notifications,
  menuItems,
  categoriesCount,
  settings,
  darkMode,
  onNavigate,
  onAdvanceOrder,
  onSeatReservation,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
}) => {
  const today = getTodayISO();

  const metrics = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'Cancelled');
    const revenue = activeOrders.reduce((sum, o) => sum + o.total, 0);
    const inKitchen = orders.filter(
      (o) => o.status === 'Placed' || o.status === 'Confirmed' || o.status === 'Preparing'
    ).length;
    const readyCount = orders.filter((o) => o.status === 'Ready').length;
    const todayRes = reservations.filter((r) => r.date === today && r.status !== 'Cancelled');
    const guestsBooked = todayRes.reduce((sum, r) => sum + r.guests, 0);
    const availableDishes = menuItems.filter((m) => m.inStock).length;
    const avgOrder = activeOrders.length > 0 ? Math.round(revenue / activeOrders.length) : 0;
    const unreadNotifications = notifications.filter((n) => !n.read).length;

    return {
      revenue,
      totalOrders: activeOrders.length,
      inKitchen,
      readyCount,
      todayBookings: todayRes.length,
      guestsBooked,
      availableDishes,
      totalDishes: menuItems.length,
      avgOrder,
      unreadNotifications,
    };
  }, [orders, reservations, notifications, menuItems, today]);

  const statusChartData = useMemo(() => {
    const statuses: OrderStatus[] = [
      'Placed',
      'Confirmed',
      'Preparing',
      'Ready',
      'Completed',
      'Cancelled',
    ];
    return statuses.map((status) => {
      const subset = orders.filter((o) => o.status === status);
      return {
        status,
        count: subset.length,
        revenue: subset.reduce((s, o) => s + o.total, 0),
      };
    });
  }, [orders]);

  const seatingData = useMemo(() => {
    const capMap = {
      'Indoor AC': settings.indoorAcTables,
      'Family Booth': settings.familyBoothTables,
      'Private Dining': settings.privateDiningTables,
      'Window Table': settings.windowTables,
    };
    return SEATING_ZONES.map((zone) => {
      const active = reservations.filter(
        (r) =>
          r.seating === zone &&
          r.date === today &&
          (r.status === 'Confirmed' || r.status === 'Seated')
      );
      const guests = active.reduce((s, r) => s + r.guests, 0);
      return { zone, bookings: active.length, guests, capacity: capMap[zone] };
    });
  }, [reservations, settings, today]);

  const kitchenQueue = useMemo(
    () =>
      orders
        .filter(
          (o) =>
            o.status === 'Placed' ||
            o.status === 'Confirmed' ||
            o.status === 'Preparing' ||
            o.status === 'Ready'
        )
        .slice(0, 5),
    [orders]
  );

  const upcomingReservations = useMemo(
    () => reservations.filter((r) => r.status === 'Confirmed' || r.status === 'Seated').slice(0, 5),
    [reservations]
  );

  const isEmpty = orders.length === 0 && reservations.length === 0 && notifications.length === 0;

  return (
    <div className="space-y-8">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#26150B] dark:text-[#FFFDF8]">
            Today at Star Annapurna
          </h1>
          <p className="text-sm text-[#6B5340] dark:text-[#C5B197] mt-1 tabular-nums">
            {settings.openingTime} – {settings.closingTime} ·{' '}
            {settings.acceptingOrders ? 'Takeaway open' : 'Takeaway paused'} ·{' '}
            {settings.acceptingReservations ? 'Reservations open' : 'Reservations paused'}
          </p>
        </div>
      </div>

      {/* KPI Strip — single flat band with subtle dividers */}
      <section
        aria-label="Key metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#E5D4B3] dark:border-[#322217] rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[#E5D4B3] dark:divide-[#322217]"
      >
        <div className="p-6">
          <p className="text-xs font-medium text-[#6B5340] dark:text-[#B5A086]">Takeaway revenue</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#26150B] dark:text-[#FFFDF8] tabular-nums">
            {formatINR(metrics.revenue)}
          </p>
          <p className="mt-1.5 text-xs text-[#6B5340] dark:text-[#B5A086] tabular-nums">
            Avg ticket {formatINR(metrics.avgOrder)} · GST {settings.gstPercent}%
          </p>
        </div>

        <div className="p-6">
          <p className="text-xs font-medium text-[#6B5340] dark:text-[#B5A086]">Active orders</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#26150B] dark:text-[#FFFDF8] tabular-nums">
            {metrics.totalOrders}
          </p>
          <p className="mt-1.5 text-xs text-[#6B5340] dark:text-[#B5A086] tabular-nums">
            {metrics.inKitchen} in kitchen · {metrics.readyCount} ready
          </p>
        </div>

        <div className="p-6 sm:border-t xl:border-t-0 border-[#E5D4B3] dark:border-[#322217]">
          <p className="text-xs font-medium text-[#6B5340] dark:text-[#B5A086]">
            Today&apos;s covers
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#26150B] dark:text-[#FFFDF8] tabular-nums">
            {metrics.guestsBooked}
          </p>
          <p className="mt-1.5 text-xs text-[#6B5340] dark:text-[#B5A086] tabular-nums">
            Across {metrics.todayBookings} reservations
          </p>
        </div>

        <div className="p-6 sm:border-t xl:border-t-0 border-[#E5D4B3] dark:border-[#322217]">
          <p className="text-xs font-medium text-[#6B5340] dark:text-[#B5A086]">
            Menu availability
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#26150B] dark:text-[#FFFDF8] tabular-nums">
            {metrics.availableDishes}/{metrics.totalDishes}
          </p>
          <p className="mt-1.5 text-xs text-[#6B5340] dark:text-[#B5A086] tabular-nums">
            {categoriesCount} categories · {metrics.totalDishes - metrics.availableDishes} sold out
          </p>
        </div>
      </section>

      {/* Real-time adminNotifications panel */}
      {notifications.length > 0 && (
        <section className="bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#E5D4B3] dark:border-[#322217] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E5D4B3] dark:border-[#322217] flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#9A6B16] dark:text-[#E9C878]" strokeWidth={1.85} />
              <h2 className="font-display text-lg font-semibold text-[#26150B] dark:text-[#FFFDF8]">
                Admin notifications
              </h2>
              {metrics.unreadNotifications > 0 && (
                <span className="text-xs font-mono text-[#9B3B2E] dark:text-[#FCA5A5] tabular-nums">
                  · {metrics.unreadNotifications} unread
                </span>
              )}
            </div>
            {metrics.unreadNotifications > 0 && (
              <button
                type="button"
                onClick={onMarkAllNotificationsRead}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#9A6B16] dark:text-[#E9C878] hover:underline cursor-pointer whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                Mark all read
              </button>
            )}
          </div>
          <div className="divide-y divide-[#EDE1CB] dark:divide-[#2D1F15] max-h-72 overflow-y-auto">
            {notifications.slice(0, 8).map((n) => (
              <div
                key={n.id}
                className={`px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  !n.read ? 'bg-[#FAF3E3]/70 dark:bg-[#271B12]/70' : ''
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap text-xs">
                    <span className="font-semibold text-[#26150B] dark:text-[#FFFDF8]">
                      {n.type === 'order_cancelled'
                        ? 'Order Cancelled'
                        : n.type === 'order_placed'
                          ? 'New Order'
                          : n.type.replace(/_/g, ' ')}
                    </span>
                    {n.orderId && (
                      <span className="font-mono text-[#6B5340] dark:text-[#E9C878]">
                        · {n.orderId}
                      </span>
                    )}
                    {n.reservationId && (
                      <span className="font-mono text-[#6B5340] dark:text-[#E9C878]">
                        · {n.reservationId}
                      </span>
                    )}
                    <span className="text-[#8C735B] dark:text-[#A99276] tabular-nums">
                      · {n.createdAtLabel}
                    </span>
                  </div>
                  <p className="text-xs text-[#4A3323] dark:text-[#D5C3AA] mt-0.5">
                    {n.customerName}
                    {n.phone ? ` (${n.phone})` : ''}
                    {n.total > 0 ? ` · ${formatINR(n.total)}` : ''}
                    {n.cancellationReason ? ` · ${n.cancellationReason}` : ''}
                    {n.refundStatus && n.refundStatus !== 'None'
                      ? ` · Refund: ${n.refundStatus}`
                      : ''}
                  </p>
                  {n.cancellationNote && (
                    <p className="text-[11px] text-[#6B5340] dark:text-[#B5A086] mt-0.5">
                      Note: {n.cancellationNote}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  {n.orderId && (
                    <button
                      type="button"
                      onClick={() => onNavigate('orders')}
                      className="text-xs font-medium text-[#9A6B16] dark:text-[#E9C878] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      View order
                    </button>
                  )}
                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => onMarkNotificationRead(n.id)}
                      className="px-2.5 py-1 rounded-md border border-[#D4BE98] dark:border-[#4A3323] text-[11px] font-medium text-[#26150B] dark:text-[#F6EEDF] hover:bg-[#F6EEDF] dark:hover:bg-[#322217] cursor-pointer whitespace-nowrap"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {isEmpty ? (
        <section className="bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#E5D4B3] dark:border-[#322217] rounded-xl p-10 text-center">
          <h2 className="font-display text-xl font-semibold text-[#26150B] dark:text-[#FFFDF8]">
            Connected to live Firestore
          </h2>
          <p className="mt-2 text-sm text-[#6B5340] dark:text-[#C5B197] max-w-md mx-auto">
            Listening in real time to orders, reservations, menuCategories, menuItems, and
            adminNotifications. New customer activity will appear here immediately.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('menu')}
              className="px-5 py-2.5 rounded-lg bg-[#26150B] hover:bg-[#3A2213] dark:bg-[#D9AC54] dark:hover:bg-[#E3BA68] text-[#FFFDF8] dark:text-[#26150B] text-xs font-semibold transition-colors cursor-pointer"
            >
              Open Menu Catalog
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Analytics row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <section className="lg:col-span-7 bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#E5D4B3] dark:border-[#322217] rounded-xl p-6 flex flex-col">
              <div className="flex items-center justify-between gap-4 mb-5">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#26150B] dark:text-[#FFFDF8]">
                    Order volume by status
                  </h2>
                  <p className="text-xs text-[#6B5340] dark:text-[#B5A086] mt-0.5">
                    Live distribution across kitchen and pickup lifecycle
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('orders')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#9A6B16] dark:text-[#E9C878] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  View all <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={statusChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke={darkMode ? '#322217' : '#EDE1CB'}
                    />
                    <XAxis
                      dataKey="status"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 12, fill: darkMode ? '#C5B197' : '#6B5340' }}
                    />
                    <YAxis
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 12, fill: darkMode ? '#C5B197' : '#6B5340' }}
                    />
                    <Tooltip
                      cursor={{ fill: darkMode ? 'rgba(217,172,84,0.08)' : 'rgba(217,172,84,0.12)' }}
                      contentStyle={{
                        backgroundColor: darkMode ? '#241810' : '#FFFDF8',
                        borderColor: darkMode ? '#4A3323' : '#E5D4B3',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: darkMode ? '#F6EEDF' : '#26150B',
                      }}
                      formatter={(val: unknown, name: unknown) =>
                        name === 'count' ? [String(val), 'Orders'] : [formatINR(Number(val)), 'Value']
                      }
                    />
                    <Bar
                      dataKey="count"
                      fill={darkMode ? '#D9AC54' : '#321E11'}
                      radius={[4, 4, 0, 0]}
                      maxBarSize={42}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="lg:col-span-5 bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#E5D4B3] dark:border-[#322217] rounded-xl p-6 flex flex-col">
              <div className="flex items-center justify-between gap-4 mb-5">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#26150B] dark:text-[#FFFDF8]">
                    Dining zone demand
                  </h2>
                  <p className="text-xs text-[#6B5340] dark:text-[#B5A086] mt-0.5">
                    Today&apos;s active bookings vs configured tables
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('reservations')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#9A6B16] dark:text-[#E9C878] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Bookings <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-4 flex-1 flex flex-col justify-center">
                {seatingData.map((row) => {
                  const pct =
                    row.capacity > 0 ? Math.min(100, Math.round((row.bookings / row.capacity) * 100)) : 0;
                  return (
                    <div key={row.zone}>
                      <div className="flex items-baseline justify-between text-xs mb-1.5">
                        <span className="font-medium text-[#26150B] dark:text-[#F6EEDF]">
                          {row.zone}
                        </span>
                        <span className="font-mono text-[#6B5340] dark:text-[#C5B197] tabular-nums">
                          {row.bookings}/{row.capacity} tables · {row.guests} guests
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#EFE3CE] dark:bg-[#2E2016] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#D9AC54] transition-transform duration-300 origin-left"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Operational queues */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#E5D4B3] dark:border-[#322217] rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E5D4B3] dark:border-[#322217] flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-[#26150B] dark:text-[#FFFDF8]">
                  Kitchen queue
                </h2>
                <span className="text-xs text-[#6B5340] dark:text-[#B5A086] tabular-nums">
                  {kitchenQueue.length} active
                </span>
              </div>
              {kitchenQueue.length === 0 ? (
                <p className="p-6 text-sm text-[#6B5340] dark:text-[#C5B197]">
                  No pending takeaway orders right now.
                </p>
              ) : (
                <div className="divide-y divide-[#EDE1CB] dark:divide-[#2D1F15]">
                  {kitchenQueue.map((ord) => {
                    const nextStatus: OrderStatus | null =
                      ord.status === 'Placed'
                        ? 'Confirmed'
                        : ord.status === 'Confirmed'
                          ? 'Preparing'
                          : ord.status === 'Preparing'
                            ? 'Ready'
                            : ord.status === 'Ready'
                              ? 'Completed'
                              : null;
                    return (
                      <div
                        key={ord.orderId}
                        className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-[#FAF4E8] dark:hover:bg-[#241810] transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-mono font-medium text-[#26150B] dark:text-[#FFFDF8]">
                              {ord.orderId}
                            </span>
                            <span className="text-[#C5B197]" aria-hidden="true">·</span>
                            <span className="text-[#6B5340] dark:text-[#C5B197] truncate">
                              {ord.customerName}
                            </span>
                          </div>
                          <p className="text-xs text-[#6B5340] dark:text-[#B5A086] mt-0.5 tabular-nums">
                            {ord.items.reduce((s, i) => s + i.quantity, 0)} items · Pickup{' '}
                            {ord.pickupTime} · {formatINR(ord.total)}
                          </p>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <OrderStatusText status={ord.status} />
                          {nextStatus && (
                            <button
                              type="button"
                              onClick={() => onAdvanceOrder(ord.orderId, nextStatus)}
                              className="px-2.5 py-1.5 rounded-md border border-[#D4BE98] dark:border-[#4A3323] text-[11px] font-semibold text-[#26150B] dark:text-[#F6EEDF] hover:bg-[#26150B] hover:text-[#FFFDF8] dark:hover:bg-[#D9AC54] dark:hover:text-[#26150B] transition-colors cursor-pointer whitespace-nowrap"
                            >
                              {ord.status === 'Placed' ? 'Accept' : `Mark ${nextStatus}`}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#E5D4B3] dark:border-[#322217] rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E5D4B3] dark:border-[#322217] flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-[#26150B] dark:text-[#FFFDF8]">
                  Upcoming tables
                </h2>
                <span className="text-xs text-[#6B5340] dark:text-[#B5A086] tabular-nums">
                  {upcomingReservations.length} open
                </span>
              </div>
              {upcomingReservations.length === 0 ? (
                <p className="p-6 text-sm text-[#6B5340] dark:text-[#C5B197]">
                  No upcoming dine-in reservations right now.
                </p>
              ) : (
                <div className="divide-y divide-[#EDE1CB] dark:divide-[#2D1F15]">
                  {upcomingReservations.map((res) => (
                    <div
                      key={res.reservationId}
                      className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-[#FAF4E8] dark:hover:bg-[#241810] transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono font-medium text-[#26150B] dark:text-[#FFFDF8]">
                            {res.reservationId}
                          </span>
                          <span className="text-[#C5B197]" aria-hidden="true">·</span>
                          <span className="text-[#6B5340] dark:text-[#C5B197] truncate">
                            {res.guestName}
                          </span>
                        </div>
                        <p className="text-xs text-[#6B5340] dark:text-[#B5A086] mt-0.5 tabular-nums">
                          {res.guests} guests · {res.seating} · {res.timeSlot}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <ReservationStatusText status={res.status} />
                        {res.status === 'Confirmed' && (
                          <button
                            type="button"
                            onClick={() => onSeatReservation(res.reservationId)}
                            className="px-2.5 py-1.5 rounded-md border border-[#D4BE98] dark:border-[#4A3323] text-[11px] font-semibold text-[#26150B] dark:text-[#F6EEDF] hover:bg-[#26150B] hover:text-[#FFFDF8] dark:hover:bg-[#D9AC54] dark:hover:text-[#26150B] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Seat guest
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
};
