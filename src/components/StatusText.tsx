import {
  CheckCircle2,
  Clock,
  Flame,
  PackageCheck,
  XCircle,
  Armchair,
  BadgeCheck,
} from 'lucide-react';
import { OrderStatus, PaymentStatus, ReservationStatus } from '../types';

export function OrderStatusText({ status }: { status: OrderStatus }) {
  switch (status) {
    case 'Placed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A6B16] dark:text-[#E9C878] whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
          Placed
        </span>
      );
    case 'Confirmed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7C5A1E] dark:text-[#F0D48A] whitespace-nowrap">
          <BadgeCheck className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
          Confirmed
        </span>
      );
    case 'Preparing':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309] dark:text-[#FBBF24] whitespace-nowrap">
          <Flame className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
          Preparing
        </span>
      );
    case 'Ready':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] whitespace-nowrap">
          <PackageCheck className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
          Ready
        </span>
      );
    case 'Completed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] dark:text-[#86EFAC] whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
          Completed
        </span>
      );
    case 'Cancelled':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9B3B2E] dark:text-[#FCA5A5] whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
          Cancelled
        </span>
      );
  }
}

export function ReservationStatusText({ status }: { status: ReservationStatus }) {
  switch (status) {
    case 'Confirmed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A6B16] dark:text-[#E9C878] whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
          Confirmed
        </span>
      );
    case 'Seated':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] whitespace-nowrap">
          <Armchair className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
          Seated
        </span>
      );
    case 'Completed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] dark:text-[#86EFAC] whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
          Completed
        </span>
      );
    case 'Cancelled':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9B3B2E] dark:text-[#FCA5A5] whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
          Cancelled
        </span>
      );
  }
}

export function PaymentStatusText({ status }: { status: PaymentStatus }) {
  const cls =
    status === 'Paid'
      ? 'text-[#15803D] dark:text-[#86EFAC]'
      : status === 'Refund Initiated' || status === 'Pending'
        ? 'text-[#B45309] dark:text-[#FBBF24]'
        : status === 'Void'
          ? 'text-[#9B3B2E] dark:text-[#FCA5A5]'
          : 'text-[#6B5340] dark:text-[#C5B197]';
  return <span className={`text-xs font-medium whitespace-nowrap ${cls}`}>{status}</span>;
}

export function DietaryIndicator({ dietary }: { dietary: 'veg' | 'non-veg' }) {
  const isVeg = dietary === 'veg';
  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A4432] dark:text-[#D5C3AA] whitespace-nowrap"
      title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
    >
      <span
        className={`inline-flex items-center justify-center w-3 h-3 border rounded-[2px] ${
          isVeg ? 'border-[#15803D]' : 'border-[#9B3B2E]'
        }`}
        aria-hidden="true"
      >
        <span
          className={`w-1.5 h-1.5 rounded-full ${isVeg ? 'bg-[#15803D]' : 'bg-[#9B3B2E]'}`}
        />
      </span>
      {isVeg ? 'Veg' : 'Non-Veg'}
    </span>
  );
}
