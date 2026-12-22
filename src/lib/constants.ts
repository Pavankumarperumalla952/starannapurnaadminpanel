import { OrderStatus, ReservationStatus, RestaurantSettings, SeatingZone } from '../types';

export const ASSETS = {
  loginHero: '/assets/aistudio/Screenshot_2026-12-22_225529_d75364f6.png',
  adminAvatar: '/src/assets/images/sa_admin_avatar_1797958882303.jpg',
  signatureBiryani: '/src/assets/images/sa_signature_biryani_1797958881720.jpg',
  signatureTandoori: '/src/assets/images/sa_signature_tandoori_1797958882827.jpg',
};

export const STOREFRONT_URL = 'https://starannapurna.vercel.app/';

export const TIME_SLOTS = [
  '11:30 AM', '12:00 PM', '12:30 PM', '1:00 PM', '1:30 PM', '2:00 PM',
  '2:30 PM', '3:00 PM', '3:30 PM', '4:00 PM', '4:30 PM', '5:00 PM',
  '5:30 PM', '6:00 PM', '6:30 PM', '7:00 PM', '7:30 PM', '8:00 PM',
  '8:30 PM', '9:00 PM', '9:30 PM', '10:00 PM', '10:30 PM', '11:00 PM',
];

export const SEATING_ZONES: SeatingZone[] = [
  'Indoor AC',
  'Family Booth',
  'Private Dining',
  'Window Table',
];

export const ORDER_STATUSES: OrderStatus[] = [
  'Placed',
  'Confirmed',
  'Preparing',
  'Ready',
  'Completed',
  'Cancelled',
];

export const RESERVATION_STATUSES: ReservationStatus[] = [
  'Confirmed',
  'Seated',
  'Completed',
  'Cancelled',
];

export const CANCELLATION_REASONS = [
  'Ordered by mistake',
  'Changed my mind',
  'Wrong items selected',
  'Delivery taking too long',
  'Kitchen item unavailable',
  'Guest requested cancellation',
];

export const DEFAULT_SETTINGS: RestaurantSettings = {
  id: 'primary',
  restaurantName: 'Star Annapurna',
  tagline: 'Indian Multi-Cuisine Restaurant — Dine-in & Takeaway',
  phone: '086939 35656',
  address: 'Main Road, Parvathipuram, Andhra Pradesh 535501',
  mapsUrl:
    'https://www.google.com/maps/place/Star+Annapurna+Multi+Cuisine+Restaurant/@18.7764512,83.4233875,17.15z/',
  openingTime: '11:30 AM',
  closingTime: '11:00 PM',
  gstPercent: 5,
  packagingFee: 40,
  acceptingOrders: true,
  acceptingReservations: true,
  indoorAcTables: 12,
  familyBoothTables: 8,
  privateDiningTables: 3,
  windowTables: 6,
};

export function formatINR(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
}

export function getTodayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60000);
  return local.toISOString().split('T')[0];
}

export function formatShortDate(ms: number): string {
  if (!ms) return 'Just now';
  return new Date(ms).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function sanitizeId(prefix: 'SA' | 'TBL'): string {
  const num = Math.floor(100000 + Math.random() * 899999);
  return `${prefix}-${num}`;
}

export function slugifyDishId(name: string): string {
  const clean = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);
  const suffix = Math.floor(100 + Math.random() * 899);
  return `custom-${clean || 'dish'}-${suffix}`;
}

export function exportRowsToCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escape = (val: string | number) => {
    const s = String(val ?? '');
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
