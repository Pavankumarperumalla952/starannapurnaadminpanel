import React, { useMemo, useState } from 'react';
import { Download, Minus, Plus, Printer, Search, Trash2, X } from 'lucide-react';
import {
  LineItem,
  MenuItem,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  RestaurantSettings,
} from '../types';
import {
  CANCELLATION_REASONS,
  exportRowsToCsv,
  formatINR,
  ORDER_STATUSES,
  TIME_SLOTS,
} from '../lib/constants';
import { OrderStatusText, PaymentStatusText } from './StatusText';

interface OrdersViewProps {
  orders: OrderRecord[];
  menuItems: MenuItem[];
  settings: RestaurantSettings;
  showCreateModal: boolean;
  onCloseCreateModal: () => void;
  onCreateOrder: (input: {
    customerName: string;
    phone: string;
    pickupTime: string;
    notes: string;
    items: LineItem[];
    paymentMethod: PaymentMethod;
  }) => Promise<void>;
  onUpdateOrder: (
    orderId: string,
    updates: Partial<{
      status: OrderStatus;
      cancellationReason: string;
      cancellationNote: string;
    }>
  ) => Promise<void>;
  onDeleteOrder: (orderId: string) => Promise<void>;
}

export const OrdersView: React.FC<OrdersViewProps> = ({
  orders,
  menuItems,
  settings,
  showCreateModal,
  onCloseCreateModal,
  onCreateOrder,
  onUpdateOrder,
  onDeleteOrder,
}) => {
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState(CANCELLATION_REASONS[0]);
  const [cancelNote, setCancelNote] = useState('');
  const [showCancelForm, setShowCancelForm] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // New order form state
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [pickupTime, setPickupTime] = useState('7:30 PM');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Online Payment');
  const [cart, setCart] = useState<LineItem[]>([]);
  const [dishSearch, setDishSearch] = useState('');
  const [formError, setFormError] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((ord) => {
      if (statusFilter !== 'All' && ord.status !== statusFilter) return false;
      if (!q) return true;
      return (
        ord.orderId.toLowerCase().includes(q) ||
        ord.customerName.toLowerCase().includes(q) ||
        ord.phone.toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, searchQuery]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.orderId === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  const matchingDishes = useMemo(() => {
    const q = dishSearch.trim().toLowerCase();
    return menuItems
      .filter((m) => m.inStock && (!q || m.name.toLowerCase().includes(q)))
      .slice(0, 8);
  }, [menuItems, dishSearch]);

  const draftSubtotal = cart.reduce((sum, it) => sum + it.price * it.quantity, 0);
  const draftGst = Math.round((draftSubtotal * settings.gstPercent) / 100);
  const draftPackaging = cart.length > 0 ? settings.packagingFee : 0;
  const draftTotal = draftSubtotal + draftGst + draftPackaging;

  const addDishToCart = (item: MenuItem) => {
    setCart((prev) => {
      const idx = prev.findIndex((p) => p.name === item.name);
      if (idx >= 0) {
        return prev.map((p, i) => (i === idx ? { ...p, quantity: Math.min(99, p.quantity + 1) } : p));
      }
      return [...prev, { name: item.name, quantity: 1, price: item.price }];
    });
  };

  const adjustCartQty = (name: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((p) => (p.name === name ? { ...p, quantity: p.quantity + delta } : p))
        .filter((p) => p.quantity > 0)
    );
  };

  const handleSubmitNewOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (customerName.trim().length < 2) {
      setFormError('Enter customer name.');
      return;
    }
    if (phone.trim().length < 6) {
      setFormError('Enter a valid phone number.');
      return;
    }
    if (cart.length === 0) {
      setFormError('Add at least one dish to the order.');
      return;
    }
    setBusy(true);
    try {
      await onCreateOrder({
        customerName,
        phone,
        pickupTime,
        notes,
        items: cart,
        paymentMethod,
      });
      setCustomerName('');
      setPhone('');
      setNotes('');
      setCart([]);
      setDishSearch('');
      onCloseCreateModal();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save order.');
    } finally {
      setBusy(false);
    }
  };

  const handleExport = () => {
    exportRowsToCsv(
      'star-annapurna-orders.csv',
      ['Order ID', 'Customer', 'Phone', 'Pickup', 'Status', 'Payment', 'Subtotal', 'GST', 'Packaging', 'Total'],
      filtered.map((o) => [
        o.orderId,
        o.customerName,
        o.phone,
        o.pickupTime,
        o.status,
        `${o.paymentMethod} (${o.paymentStatus})`,
        o.subtotal,
        o.gst,
        o.packaging,
        o.total,
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#EFE3CE] dark:bg-[#241810] w-fit max-w-full overflow-x-auto">
          {(['All', ...ORDER_STATUSES] as const).map((tab) => {
            const count =
              tab === 'All' ? orders.length : orders.filter((o) => o.status === tab).length;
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
                {tab} <span className="font-mono opacity-70 ml-1 tabular-nums">{count}</span>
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
              placeholder="Search ID, name or phone"
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#E5D4B3] dark:border-[#3A271B] text-xs text-[#26150B] dark:text-[#F6EEDF] placeholder:text-[#8C735B] focus:outline-none focus:ring-2 focus:ring-[#D9AC54]"
            />
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D4BE98] dark:border-[#4A3323] text-xs font-medium text-[#26150B] dark:text-[#F6EEDF] hover:bg-[#F6EEDF] dark:hover:bg-[#241810] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Orders table */}
      <div className="bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#E5D4B3] dark:border-[#322217] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5D4B3] dark:border-[#322217] bg-[#FAF4E8] dark:bg-[#241810] text-xs font-medium text-[#6B5340] dark:text-[#B5A086]">
                <th className="py-3 px-5 whitespace-nowrap">Order</th>
                <th className="py-3 px-4 whitespace-nowrap">Customer</th>
                <th className="py-3 px-4 whitespace-nowrap">Pickup</th>
                <th className="py-3 px-4 whitespace-nowrap">Items</th>
                <th className="py-3 px-4 whitespace-nowrap">Payment</th>
                <th className="py-3 px-4 whitespace-nowrap">Status</th>
                <th className="py-3 px-5 text-right whitespace-nowrap">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE1CB] dark:divide-[#2D1F15] text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 px-5 text-center text-sm text-[#6B5340] dark:text-[#C5B197]">
                    No takeaway orders match your current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((ord) => (
                  <tr
                    key={ord.orderId}
                    onClick={() => {
                      setSelectedOrderId(ord.orderId);
                      setShowCancelForm(false);
                    }}
                    className="hover:bg-[#FAF4E8] dark:hover:bg-[#251911] transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <span className="font-mono text-xs font-semibold text-[#26150B] dark:text-[#FFFDF8]">
                        {ord.orderId}
                      </span>
                      <p className="text-[11px] text-[#8C735B] dark:text-[#A99276] mt-0.5 tabular-nums">
                        {ord.createdAtLabel}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="text-sm font-medium text-[#26150B] dark:text-[#F6EEDF]">
                        {ord.customerName}
                      </p>
                      <p className="text-xs font-mono text-[#6B5340] dark:text-[#B5A086] tabular-nums">
                        {ord.phone}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#4A3323] dark:text-[#D5C3AA] whitespace-nowrap tabular-nums">
                      {ord.pickupTime}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#4A3323] dark:text-[#D5C3AA] whitespace-nowrap tabular-nums">
                      {ord.items.reduce((s, i) => s + i.quantity, 0)} items
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="text-xs text-[#4A3323] dark:text-[#D5C3AA]">{ord.paymentMethod}</p>
                      <PaymentStatusText status={ord.paymentStatus} />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <OrderStatusText status={ord.status} />
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono text-sm font-semibold text-[#26150B] dark:text-[#FFFDF8] whitespace-nowrap tabular-nums">
                      {formatINR(ord.total)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order detail drawer */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            className="fixed inset-0 bg-[#1A0E07]/50"
            aria-label="Close order details"
            onClick={() => setSelectedOrderId(null)}
          />
          <div className="relative z-10 w-full max-w-md bg-[#FFFDF8] dark:bg-[#1E140E] border-l border-[#E5D4B3] dark:border-[#322217] h-full flex flex-col shadow-2xl">
            <div className="px-6 py-4 border-b border-[#E5D4B3] dark:border-[#322217] flex items-center justify-between">
              <div>
                <p className="font-mono text-sm font-semibold text-[#26150B] dark:text-[#FFFDF8]">
                  {selectedOrder.orderId}
                </p>
                <p className="text-xs text-[#6B5340] dark:text-[#B5A086] tabular-nums">
                  {selectedOrder.createdAtLabel} · Pickup {selectedOrder.pickupTime}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="p-2 rounded-lg text-[#6B5340] dark:text-[#C5B197] hover:bg-[#F6EEDF] dark:hover:bg-[#2A1C13] cursor-pointer"
                  title="Print receipt"
                >
                  <Printer className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrderId(null)}
                  className="p-2 rounded-lg text-[#6B5340] dark:text-[#C5B197] hover:bg-[#F6EEDF] dark:hover:bg-[#2A1C13] cursor-pointer"
                  aria-label="Close drawer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Customer */}
              <div>
                <p className="text-xs font-medium text-[#6B5340] dark:text-[#B5A086] mb-1">Customer</p>
                <p className="text-base font-semibold text-[#26150B] dark:text-[#FFFDF8]">
                  {selectedOrder.customerName}
                </p>
                <p className="text-xs font-mono text-[#6B5340] dark:text-[#C5B197] mt-0.5 tabular-nums">
                  {selectedOrder.phone}
                </p>
                {selectedOrder.notes && (
                  <p className="mt-2.5 p-3 rounded-lg bg-[#FAF4E8] dark:bg-[#261A12] text-xs text-[#4A3323] dark:text-[#D5C3AA]">
                    Kitchen note: {selectedOrder.notes}
                  </p>
                )}
              </div>

              {/* Status controls */}
              <div className="pt-4 border-t border-[#EDE1CB] dark:border-[#2D1F15] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#6B5340] dark:text-[#B5A086]">
                    Fulfillment status
                  </span>
                  <OrderStatusText status={selectedOrder.status} />
                </div>

                {selectedOrder.status === 'Placed' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onUpdateOrder(selectedOrder.orderId, { status: 'Confirmed' })}
                      className="flex-1 px-3 py-2 rounded-lg bg-[#26150B] hover:bg-[#3A2213] dark:bg-[#D9AC54] dark:hover:bg-[#E3BA68] text-[#FFFDF8] dark:text-[#26150B] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      Accept Order
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setCancelReason('Kitchen item unavailable');
                        setShowCancelForm(true);
                      }}
                      className="flex-1 px-3 py-2 rounded-lg border border-[#9B3B2E] text-[#9B3B2E] dark:text-[#FCA5A5] hover:bg-[#9B3B2E]/10 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      Reject Order
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {(['Placed', 'Confirmed', 'Preparing', 'Ready', 'Completed'] as OrderStatus[]).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={busy || selectedOrder.status === st}
                        onClick={() => onUpdateOrder(selectedOrder.orderId, { status: st })}
                        className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                          selectedOrder.status === st
                            ? 'bg-[#26150B] text-[#FFFDF8] dark:bg-[#D9AC54] dark:text-[#26150B]'
                            : 'border border-[#D4BE98] dark:border-[#4A3323] text-[#4A3323] dark:text-[#D5C3AA] hover:bg-[#F6EEDF] dark:hover:bg-[#281B12]'
                        }`}
                      >
                        {st}
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Payment (read-only verification status — no fake success/refunds) */}
              <div className="pt-4 border-t border-[#EDE1CB] dark:border-[#2D1F15] space-y-2">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-[#6B5340] dark:text-[#B5A086]">
                      Payment · {selectedOrder.paymentMethod}
                    </p>
                    <div className="mt-1 flex items-center gap-2 flex-wrap">
                      <PaymentStatusText status={selectedOrder.paymentStatus} />
                      {selectedOrder.refundStatus !== 'None' && (
                        <span className="text-xs text-[#9B3B2E] dark:text-[#FCA5A5]">
                          · Refund: {selectedOrder.refundStatus}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                {(selectedOrder.transactionId || selectedOrder.paymentReference) && (
                  <p className="text-[11px] font-mono text-[#6B5340] dark:text-[#B5A086] tabular-nums">
                    Ref: {selectedOrder.transactionId ?? selectedOrder.paymentReference}
                  </p>
                )}
                <p className="text-[11px] text-[#8C735B] dark:text-[#A99276] leading-relaxed">
                  Payment confirmation and refunds must be verified through your payment gateway;
                  manual overrides are disabled.
                </p>
              </div>

              {/* Items breakdown */}
              <div className="pt-4 border-t border-[#EDE1CB] dark:border-[#2D1F15]">
                <p className="text-xs font-medium text-[#6B5340] dark:text-[#B5A086] mb-3">
                  Order items
                </p>
                <div className="space-y-2.5">
                  {selectedOrder.items.map((item, i) => (
                    <div key={`${item.name}-${i}`} className="flex items-start justify-between gap-3 text-sm">
                      <span className="text-[#26150B] dark:text-[#F6EEDF]">
                        <span className="font-mono text-xs text-[#8C735B] mr-2 tabular-nums">
                          {item.quantity}×
                        </span>
                        {item.name}
                      </span>
                      <span className="font-mono text-xs text-[#4A3323] dark:text-[#D5C3AA] whitespace-nowrap tabular-nums">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-5 pt-4 border-t border-[#EDE1CB] dark:border-[#2D1F15] space-y-1.5 text-xs">
                  <div className="flex justify-between text-[#6B5340] dark:text-[#B5A086]">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">{formatINR(selectedOrder.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#6B5340] dark:text-[#B5A086]">
                    <span>GST ({settings.gstPercent}%)</span>
                    <span className="font-mono tabular-nums">{formatINR(selectedOrder.gst)}</span>
                  </div>
                  <div className="flex justify-between text-[#6B5340] dark:text-[#B5A086]">
                    <span>Hot-Seal Packaging</span>
                    <span className="font-mono tabular-nums">{formatINR(selectedOrder.packaging)}</span>
                  </div>
                  <div className="pt-2 flex justify-between text-base font-semibold text-[#26150B] dark:text-[#FFFDF8]">
                    <span>Total</span>
                    <span className="font-mono tabular-nums">{formatINR(selectedOrder.total)}</span>
                  </div>
                </div>
              </div>

              {/* Cancellation details or action */}
              {selectedOrder.status === 'Cancelled' && (
                <div className="p-3.5 rounded-lg bg-[#9B3B2E]/10 text-xs text-[#9B3B2E] dark:text-[#FCA5A5] space-y-1">
                  <p className="font-semibold">
                    Cancelled{selectedOrder.cancellationReason ? `: ${selectedOrder.cancellationReason}` : ''}
                  </p>
                  {selectedOrder.cancellationNote && <p>{selectedOrder.cancellationNote}</p>}
                  {selectedOrder.cancelledAtLabel && (
                    <p className="opacity-80 tabular-nums">At {selectedOrder.cancelledAtLabel}</p>
                  )}
                </div>
              )}

              {selectedOrder.status !== 'Cancelled' && showCancelForm && (
                <div className="p-4 rounded-lg bg-[#FAF4E8] dark:bg-[#261A12] border border-[#E5D4B3] dark:border-[#3A271B] space-y-3">
                  <p className="text-xs font-semibold text-[#26150B] dark:text-[#FFFDF8]">
                    Cancel order {selectedOrder.orderId}
                  </p>
                  <select
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#D4BE98] dark:border-[#4A3323] text-xs text-[#26150B] dark:text-[#F6EEDF]"
                  >
                    {CANCELLATION_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={cancelNote}
                    onChange={(e) => setCancelNote(e.target.value)}
                    placeholder="Optional note..."
                    className="w-full px-3 py-2 rounded-lg bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#D4BE98] dark:border-[#4A3323] text-xs text-[#26150B] dark:text-[#F6EEDF]"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await onUpdateOrder(selectedOrder.orderId, {
                          status: 'Cancelled',
                          cancellationReason: cancelReason,
                          cancellationNote: cancelNote,
                        });
                        setShowCancelForm(false);
                        setCancelNote('');
                      }}
                      className="px-3 py-1.5 rounded-md bg-[#9B3B2E] text-white text-xs font-semibold cursor-pointer"
                    >
                      Confirm Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCancelForm(false)}
                      className="px-3 py-1.5 rounded-md text-xs text-[#6B5340] dark:text-[#C5B197] cursor-pointer"
                    >
                      Keep Order
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-[#E5D4B3] dark:border-[#322217] flex items-center justify-between">
              {selectedOrder.status !== 'Cancelled' ? (
                <button
                  type="button"
                  onClick={() => setShowCancelForm((v) => !v)}
                  className="text-xs font-medium text-[#9B3B2E] dark:text-[#FCA5A5] hover:underline cursor-pointer"
                >
                  Cancel order
                </button>
              ) : (
                <span />
              )}

              {confirmDeleteId === selectedOrder.orderId ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await onDeleteOrder(selectedOrder.orderId);
                      setConfirmDeleteId(null);
                      setSelectedOrderId(null);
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
                    No
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(selectedOrder.orderId)}
                  className="inline-flex items-center gap-1.5 text-xs text-[#6B5340] dark:text-[#C5B197] hover:text-[#9B3B2E] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create Order Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            className="fixed inset-0 bg-[#1A0E07]/55"
            aria-label="Close modal"
            onClick={onCloseCreateModal}
          />
          <form
            onSubmit={handleSubmitNewOrder}
            className="relative z-10 w-full max-w-2xl max-h-[90vh] bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#E5D4B3] dark:border-[#322217] rounded-xl flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="px-6 py-4 border-b border-[#E5D4B3] dark:border-[#322217] flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[#26150B] dark:text-[#FFFDF8]">
                Log Takeaway Order
              </h2>
              <button
                type="button"
                onClick={onCloseCreateModal}
                className="p-1.5 rounded-lg text-[#6B5340] hover:bg-[#F6EEDF] dark:hover:bg-[#2A1C13] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                    Customer name
                  </label>
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Suresh Babu"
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
                    placeholder="e.g. 98481 22410"
                    className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                    Pickup time
                  </label>
                  <select
                    value={pickupTime}
                    onChange={(e) => setPickupTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF]"
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                    Payment method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF]"
                  >
                    <option value="Online Payment">Online Payment (Pending verification)</option>
                    <option value="Cash on Delivery">Cash on Delivery (Pending)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                  Add dishes from menu
                </label>
                <input
                  value={dishSearch}
                  onChange={(e) => setDishSearch(e.target.value)}
                  placeholder="Search Biryani, Paneer, Chicken 65..."
                  className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF] mb-2"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                  {matchingDishes.map((dish) => (
                    <button
                      key={dish.id}
                      type="button"
                      onClick={() => addDishToCart(dish)}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#E5D4B3] dark:border-[#3A271B] text-left hover:bg-[#FAF4E8] dark:hover:bg-[#261A12] cursor-pointer"
                    >
                      <span className="text-xs font-medium text-[#26150B] dark:text-[#F6EEDF] truncate">
                        {dish.name}
                      </span>
                      <span className="font-mono text-xs text-[#6B5340] dark:text-[#E9C878] shrink-0 tabular-nums">
                        {formatINR(dish.price)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {cart.length > 0 && (
                <div className="pt-3 border-t border-[#EDE1CB] dark:border-[#2D1F15] space-y-2">
                  {cart.map((it) => (
                    <div key={it.name} className="flex items-center justify-between text-xs">
                      <span className="text-[#26150B] dark:text-[#F6EEDF] font-medium truncate pr-2">
                        {it.name}
                      </span>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => adjustCartQty(it.name, -1)}
                            className="p-1 rounded border border-[#D4BE98] dark:border-[#4A3323] cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-5 text-center font-mono tabular-nums">{it.quantity}</span>
                          <button
                            type="button"
                            onClick={() => adjustCartQty(it.name, 1)}
                            className="p-1 rounded border border-[#D4BE98] dark:border-[#4A3323] cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="font-mono w-16 text-right tabular-nums">
                          {formatINR(it.price * it.quantity)}
                        </span>
                      </div>
                    </div>
                  ))}
                  <div className="pt-3 border-t border-[#EDE1CB] dark:border-[#2D1F15] text-xs space-y-1">
                    <div className="flex justify-between text-[#6B5340] dark:text-[#B5A086]">
                      <span>Subtotal</span>
                      <span className="font-mono tabular-nums">{formatINR(draftSubtotal)}</span>
                    </div>
                    <div className="flex justify-between text-[#6B5340] dark:text-[#B5A086]">
                      <span>GST ({settings.gstPercent}%)</span>
                      <span className="font-mono tabular-nums">{formatINR(draftGst)}</span>
                    </div>
                    <div className="flex justify-between text-[#6B5340] dark:text-[#B5A086]">
                      <span>Hot-Seal Packaging</span>
                      <span className="font-mono tabular-nums">{formatINR(draftPackaging)}</span>
                    </div>
                    <div className="flex justify-between text-sm font-semibold text-[#26150B] dark:text-[#FFFDF8] pt-1">
                      <span>Total</span>
                      <span className="font-mono tabular-nums">{formatINR(draftTotal)}</span>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#4A3323] dark:text-[#D5C3AA] mb-1">
                  Kitchen / packing note (optional)
                </label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Extra raita, medium spice..."
                  className="w-full px-3 py-2 rounded-lg bg-[#FBF7F0] dark:bg-[#140D08] border border-[#D4BE98] dark:border-[#4A3323] text-sm text-[#26150B] dark:text-[#F6EEDF]"
                />
              </div>

              {formError && (
                <p role="alert" className="text-xs font-medium text-[#9B3B2E] dark:text-[#FCA5A5]">
                  {formError}
                </p>
              )}
            </div>

            <div className="px-6 py-4 border-t border-[#E5D4B3] dark:border-[#322217] flex items-center justify-end gap-3">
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
                {busy ? 'Saving...' : `Create Order · ${formatINR(draftTotal)}`}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
