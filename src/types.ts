export type NavView =
  | 'overview'
  | 'orders'
  | 'reservations'
  | 'menu'
  | 'customers'
  | 'settings';

export type OrderStatus =
  | 'Placed'
  | 'Confirmed'
  | 'Preparing'
  | 'Ready'
  | 'Completed'
  | 'Cancelled';

export type PaymentMethod = 'Online Payment' | 'Cash on Delivery';
export type PaymentStatus = 'Pending' | 'Paid' | 'Refund Initiated' | 'Refunded' | 'Void';
export type RefundStatus = 'None' | 'Pending' | 'Refund Pending' | 'Refunded';

export type ReservationStatus = 'Confirmed' | 'Seated' | 'Completed' | 'Cancelled';
export type SeatingZone = 'Indoor AC' | 'Family Booth' | 'Private Dining' | 'Window Table';

export type MenuCategoryId = string;

export type DietaryType = 'veg' | 'non-veg';
export type SpiceLevel = 'Mild' | 'Medium' | 'Spicy';

export type AdminRole = 'owner' | 'manager' | 'staff';

export interface LineItem {
  name: string;
  quantity: number;
  price: number;
}

export interface OrderRecord {
  orderId: string;
  ownerId: string;
  customerName: string;
  phone: string;
  pickupTime: string;
  notes: string;
  items: LineItem[];
  subtotal: number;
  gst: number;
  packaging: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  refundStatus: RefundStatus;
  transactionId?: string;
  paymentReference?: string;
  status: OrderStatus;
  cancellationReason: string;
  cancellationNote: string;
  cancelledAtMs: number;
  cancelledAtLabel: string;
  createdAtMs: number;
  updatedAtMs: number;
  createdAtLabel: string;
}

export interface ReservationRecord {
  reservationId: string;
  ownerId: string;
  guestName: string;
  phone: string;
  date: string;
  timeSlot: string;
  guests: number;
  seating: SeatingZone;
  notes: string;
  preOrderItems: LineItem[];
  preOrderTotal: number;
  status: ReservationStatus;
  cancellationReason: string;
  createdAtMs: number;
  updatedAtMs: number;
  createdAtLabel: string;
}

export interface AdminNotificationRecord {
  id: string;
  orderId: string;
  reservationId: string;
  ownerId: string;
  type: string;
  customerName: string;
  phone: string;
  cancellationReason: string;
  cancellationNote: string;
  paymentMethod: string;
  refundStatus: string;
  total: number;
  read: boolean;
  createdAtMs: number;
  createdAtLabel: string;
}

export interface MenuCategory {
  id: MenuCategoryId;
  name: string;
  tagline: string;
  sortOrder?: number;
  image?: string;
  persisted?: boolean;
}

export interface MenuItem {
  id: string;
  categoryId: MenuCategoryId;
  name: string;
  description: string;
  price: number;
  dietary: DietaryType;
  spice: SpiceLevel;
  signature: boolean;
  inStock: boolean;
  image?: string;
  isCustom?: boolean;
  persisted?: boolean;
}

export interface RestaurantSettings {
  id: string;
  restaurantName: string;
  tagline: string;
  phone: string;
  address: string;
  mapsUrl: string;
  openingTime: string;
  closingTime: string;
  gstPercent: number;
  packagingFee: number;
  acceptingOrders: boolean;
  acceptingReservations: boolean;
  indoorAcTables: number;
  familyBoothTables: number;
  privateDiningTables: number;
  windowTables: number;
}

export interface AdminUserRecord {
  uid: string;
  email: string;
  name: string;
  role: AdminRole;
}

export interface CustomerSummary {
  key: string;
  name: string;
  phone: string;
  ordersCount: number;
  reservationsCount: number;
  completedSpend: number;
  totalSpend: number;
  cancelledCount: number;
  lastVisitMs: number;
  lastVisitLabel: string;
  favoriteDish: string;
  preferredSeating: SeatingZone | null;
  orders: OrderRecord[];
  reservations: ReservationRecord[];
}
