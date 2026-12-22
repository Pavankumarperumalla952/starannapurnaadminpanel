import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import {
  AdminNotificationRecord,
  AdminRole,
  AdminUserRecord,
  LineItem,
  MenuCategory,
  MenuItem,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  RefundStatus,
  ReservationRecord,
  ReservationStatus,
  RestaurantSettings,
  SeatingZone,
} from '../types';
import { BASELINE_MENU_ITEMS, MENU_CATEGORIES } from '../data/menuCatalog';
import { DEFAULT_SETTINGS, formatShortDate, sanitizeId } from './constants';
import { db, handleFirestoreError, OperationType } from './firebase';

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (
    val &&
    typeof val === 'object' &&
    'toMillis' in val &&
    typeof (val as { toMillis: unknown }).toMillis === 'function'
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const parsed = Date.parse(val);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

function sanitizeLineItems(items: LineItem[]): LineItem[] {
  return items.slice(0, 40).map((it) => ({
    name: String(it.name || 'Dish').trim().slice(0, 120) || 'Dish',
    quantity: Math.max(1, Math.min(99, Math.round(Number(it.quantity) || 1))),
    price: Math.max(0, Math.min(50000, Number(it.price) || 0)),
  }));
}

function normalizePaymentStatus(raw: unknown): PaymentStatus {
  const val = String(raw ?? 'Pending');
  if (
    val === 'Paid' ||
    val === 'Refund Initiated' ||
    val === 'Refunded' ||
    val === 'Void'
  ) {
    return val;
  }
  return 'Pending';
}

function normalizeRefundStatus(raw: unknown): RefundStatus {
  const val = String(raw ?? 'None');
  if (val === 'Pending' || val === 'Refund Pending' || val === 'Refunded') {
    return val;
  }
  return 'None';
}

function normalizeOrderStatus(raw: unknown): OrderStatus {
  const val = String(raw ?? 'Placed');
  if (
    val === 'Placed' ||
    val === 'Confirmed' ||
    val === 'Preparing' ||
    val === 'Ready' ||
    val === 'Completed' ||
    val === 'Cancelled'
  ) {
    return val;
  }
  return 'Placed';
}

function mapOrder(id: string, data: Record<string, unknown>): OrderRecord {
  const createdAtMs = toMillis(data.createdAt);
  const updatedAtMs = toMillis(data.updatedAt) || createdAtMs;
  const cancelledAtMs = toMillis(data.cancelledAt);
  const itemsRaw = Array.isArray(data.items) ? data.items : [];
  const txId =
    typeof data.transactionId === 'string' && data.transactionId.trim()
      ? data.transactionId.trim()
      : undefined;
  const payRef =
    typeof data.paymentReference === 'string' && data.paymentReference.trim()
      ? data.paymentReference.trim()
      : typeof data.paymentId === 'string' && data.paymentId.trim()
        ? data.paymentId.trim()
        : undefined;

  return {
    orderId: String(data.orderId ?? id),
    ownerId: String(data.ownerId ?? ''),
    customerName: String(data.customerName ?? ''),
    phone: String(data.phone ?? ''),
    pickupTime: String(data.pickupTime ?? ''),
    notes: String(data.notes ?? ''),
    items: itemsRaw.map((item) => {
      const rec = (item ?? {}) as Record<string, unknown>;
      return {
        name: String(rec.name ?? 'Dish'),
        quantity: Number(rec.quantity ?? 1),
        price: Number(rec.price ?? 0),
      };
    }),
    subtotal: Number(data.subtotal ?? 0),
    gst: Number(data.gst ?? 0),
    packaging: Number(data.packaging ?? 0),
    total: Number(data.total ?? 0),
    paymentMethod:
      data.paymentMethod === 'Online Payment' ? 'Online Payment' : 'Cash on Delivery',
    paymentStatus: normalizePaymentStatus(data.paymentStatus),
    refundStatus: normalizeRefundStatus(data.refundStatus),
    transactionId: txId,
    paymentReference: payRef,
    status: normalizeOrderStatus(data.status),
    cancellationReason: String(data.cancellationReason ?? ''),
    cancellationNote: String(data.cancellationNote ?? ''),
    cancelledAtMs,
    cancelledAtLabel: cancelledAtMs ? formatShortDate(cancelledAtMs) : '',
    createdAtMs,
    updatedAtMs,
    createdAtLabel: formatShortDate(createdAtMs),
  };
}

function mapReservation(id: string, data: Record<string, unknown>): ReservationRecord {
  const createdAtMs = toMillis(data.createdAt);
  const updatedAtMs = toMillis(data.updatedAt) || createdAtMs;
  const itemsRaw = Array.isArray(data.preOrderItems) ? data.preOrderItems : [];
  return {
    reservationId: String(data.reservationId ?? id),
    ownerId: String(data.ownerId ?? ''),
    guestName: String(data.guestName ?? ''),
    phone: String(data.phone ?? ''),
    date: String(data.date ?? ''),
    timeSlot: String(data.timeSlot ?? ''),
    guests: Number(data.guests ?? 2),
    seating: (['Indoor AC', 'Family Booth', 'Private Dining', 'Window Table'].includes(
      String(data.seating)
    )
      ? data.seating
      : 'Family Booth') as SeatingZone,
    notes: String(data.notes ?? ''),
    preOrderItems: itemsRaw.map((item) => {
      const rec = (item ?? {}) as Record<string, unknown>;
      return {
        name: String(rec.name ?? 'Dish'),
        quantity: Number(rec.quantity ?? 1),
        price: Number(rec.price ?? 0),
      };
    }),
    preOrderTotal: Number(data.preOrderTotal ?? 0),
    status: (['Confirmed', 'Seated', 'Completed', 'Cancelled'].includes(String(data.status))
      ? data.status
      : 'Confirmed') as ReservationStatus,
    cancellationReason: String(data.cancellationReason ?? ''),
    createdAtMs,
    updatedAtMs,
    createdAtLabel: formatShortDate(createdAtMs),
  };
}

function mapNotification(id: string, data: Record<string, unknown>): AdminNotificationRecord {
  const createdAtMs = toMillis(data.createdAt);
  return {
    id,
    orderId: String(data.orderId ?? ''),
    reservationId: String(data.reservationId ?? ''),
    ownerId: String(data.ownerId ?? ''),
    type: String(data.type ?? 'notification'),
    customerName: String(data.customerName ?? data.guestName ?? ''),
    phone: String(data.phone ?? ''),
    cancellationReason: String(data.cancellationReason ?? ''),
    cancellationNote: String(data.cancellationNote ?? ''),
    paymentMethod: String(data.paymentMethod ?? ''),
    refundStatus: String(data.refundStatus ?? 'None'),
    total: Number(data.total ?? 0),
    read: Boolean(data.read),
    createdAtMs,
    createdAtLabel: formatShortDate(createdAtMs),
  };
}

function mapMenuCategory(id: string, data: Record<string, unknown>, idx: number): MenuCategory {
  return {
    id: String(data.id ?? id),
    name: String(data.name ?? id),
    tagline: String(data.tagline ?? data.description ?? ''),
    sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : idx,
    image: typeof data.image === 'string' ? data.image : undefined,
    persisted: true,
  };
}

function mapMenuItem(id: string, data: Record<string, unknown>): MenuItem {
  const available =
    typeof data.inStock === 'boolean'
      ? data.inStock
      : typeof data.available === 'boolean'
        ? data.available
        : true;
  return {
    id: String(data.id ?? id),
    categoryId: String(data.categoryId ?? 'starters'),
    name: String(data.name ?? ''),
    description: String(data.description ?? ''),
    price: Number(data.price ?? 0),
    dietary: data.dietary === 'non-veg' ? 'non-veg' : 'veg',
    spice: data.spice === 'Mild' || data.spice === 'Spicy' ? data.spice : 'Medium',
    signature: Boolean(data.signature),
    inStock: available,
    image: typeof data.image === 'string' ? data.image : undefined,
    persisted: true,
  };
}

function mapSettings(data: Record<string, unknown>): RestaurantSettings {
  return {
    id: String(data.id ?? 'primary'),
    restaurantName: String(data.restaurantName ?? DEFAULT_SETTINGS.restaurantName),
    tagline: String(data.tagline ?? DEFAULT_SETTINGS.tagline),
    phone: String(data.phone ?? DEFAULT_SETTINGS.phone),
    address: String(data.address ?? DEFAULT_SETTINGS.address),
    mapsUrl: String(data.mapsUrl ?? DEFAULT_SETTINGS.mapsUrl),
    openingTime: String(data.openingTime ?? DEFAULT_SETTINGS.openingTime),
    closingTime: String(data.closingTime ?? DEFAULT_SETTINGS.closingTime),
    gstPercent: Number(data.gstPercent ?? DEFAULT_SETTINGS.gstPercent),
    packagingFee: Number(data.packagingFee ?? DEFAULT_SETTINGS.packagingFee),
    acceptingOrders: data.acceptingOrders !== false,
    acceptingReservations: data.acceptingReservations !== false,
    indoorAcTables: Number(data.indoorAcTables ?? DEFAULT_SETTINGS.indoorAcTables),
    familyBoothTables: Number(data.familyBoothTables ?? DEFAULT_SETTINGS.familyBoothTables),
    privateDiningTables: Number(
      data.privateDiningTables ?? DEFAULT_SETTINGS.privateDiningTables
    ),
    windowTables: Number(data.windowTables ?? DEFAULT_SETTINGS.windowTables),
  };
}

function formatSnapshotError(error: unknown, path: string): string {
  const msg = error instanceof Error ? error.message : String(error);
  console.error(`Firestore listener error (${path}):`, msg);
  return `${path}: ${msg}`;
}

// ---------------------------------------------------------------------------
// Real-time subscriptions (onSnapshot) for exact existing collections
// ---------------------------------------------------------------------------

export function subscribeOrders(
  onData: (rows: OrderRecord[]) => void,
  onError: (message: string) => void
): Unsubscribe {
  const path = 'orders';
  return onSnapshot(
    query(collection(db, path), limit(150)),
    (snap) => {
      const list = snap.docs
        .map((d) => mapOrder(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(list);
    },
    (err) => onError(formatSnapshotError(err, path))
  );
}

export function subscribeReservations(
  onData: (rows: ReservationRecord[]) => void,
  onError: (message: string) => void
): Unsubscribe {
  const path = 'reservations';
  return onSnapshot(
    query(collection(db, path), limit(150)),
    (snap) => {
      const list = snap.docs
        .map((d) => mapReservation(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(list);
    },
    (err) => onError(formatSnapshotError(err, path))
  );
}

export function subscribeMenuCategories(
  onData: (rows: MenuCategory[]) => void,
  onError: (message: string) => void
): Unsubscribe {
  const path = 'menuCategories';
  return onSnapshot(
    query(collection(db, path), limit(100)),
    (snap) => {
      const list = snap.docs
        .map((d, idx) => mapMenuCategory(d.id, d.data() as Record<string, unknown>, idx))
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name));
      onData(list);
    },
    (err) => onError(formatSnapshotError(err, path))
  );
}

export function subscribeMenuItems(
  onData: (rows: MenuItem[]) => void,
  onError: (message: string) => void
): Unsubscribe {
  const path = 'menuItems';
  return onSnapshot(
    query(collection(db, path), limit(250)),
    (snap) => {
      const list = snap.docs
        .map((d) => mapMenuItem(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.categoryId.localeCompare(b.categoryId) || a.name.localeCompare(b.name));
      onData(list);
    },
    (err) => onError(formatSnapshotError(err, path))
  );
}

export function subscribeAdminNotifications(
  onData: (rows: AdminNotificationRecord[]) => void,
  onError: (message: string) => void
): Unsubscribe {
  const path = 'adminNotifications';
  return onSnapshot(
    query(collection(db, path), limit(100)),
    (snap) => {
      const list = snap.docs
        .map((d) => mapNotification(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(list);
    },
    (err) => onError(formatSnapshotError(err, path))
  );
}

// ---------------------------------------------------------------------------
// One-time config / RBAC lookups
// ---------------------------------------------------------------------------

export async function checkIsAdminDoc(uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('permission')) {
      return false;
    }
    return false;
  }
}

export async function fetchSettings(): Promise<RestaurantSettings> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'primary'));
    if (!snap.exists()) return DEFAULT_SETTINGS;
    return mapSettings(snap.data() as Record<string, unknown>);
  } catch {
    // Existing customer DB rules may not define settings/primary yet
    return DEFAULT_SETTINGS;
  }
}

export async function fetchAdmins(): Promise<AdminUserRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'admins'), limit(50)));
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        uid: String(data.uid ?? d.id),
        email: String(data.email ?? ''),
        name: String(data.name ?? ''),
        role: (['owner', 'manager', 'staff'].includes(String(data.role))
          ? data.role
          : 'staff') as AdminRole,
      };
    });
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Order & Notification mutations
// ---------------------------------------------------------------------------

export interface CreateOrderInput {
  ownerId: string;
  customerName: string;
  phone: string;
  pickupTime: string;
  notes: string;
  items: LineItem[];
  paymentMethod: PaymentMethod;
  gstPercent: number;
  packagingFee: number;
}

export async function createOrder(input: CreateOrderInput): Promise<OrderRecord> {
  const orderId = sanitizeId('SA');
  const path = `orders/${orderId}`;
  const items = sanitizeLineItems(input.items);
  const subtotal = items.reduce((sum, it) => sum + it.price * it.quantity, 0);
  const gst = Math.round((subtotal * Math.max(0, input.gstPercent)) / 100);
  const packaging = Math.max(0, Math.round(input.packagingFee));
  const total = subtotal + gst + packaging;

  // Never fabricate online payment confirmation; keep Pending until verified by payment gateway
  const paymentStatus: PaymentStatus = 'Pending';

  const payload = {
    orderId,
    ownerId: input.ownerId,
    customerName: input.customerName.trim().slice(0, 100),
    phone: input.phone.trim().slice(0, 20),
    pickupTime: input.pickupTime.trim().slice(0, 40),
    notes: input.notes.trim().slice(0, 300),
    items,
    subtotal,
    gst,
    packaging,
    total,
    paymentMethod: input.paymentMethod,
    paymentStatus,
    refundStatus: 'None' as RefundStatus,
    status: 'Placed' as OrderStatus,
    cancellationReason: '',
    cancellationNote: '',
    cancelledAt: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'orders', orderId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  const now = Date.now();
  return {
    ...payload,
    cancelledAtMs: 0,
    cancelledAtLabel: '',
    createdAtMs: now,
    updatedAtMs: now,
    createdAtLabel: formatShortDate(now),
  };
}

export async function updateOrderFields(
  orderId: string,
  updates: Partial<{
    status: OrderStatus;
    cancellationReason: string;
    cancellationNote: string;
    pickupTime: string;
    notes: string;
  }>
): Promise<void> {
  const path = `orders/${orderId}`;
  const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.status !== undefined) {
    clean.status = updates.status;
    if (updates.status === 'Cancelled') {
      clean.cancelledAt = serverTimestamp();
    }
  }
  if (updates.cancellationReason !== undefined) {
    clean.cancellationReason = updates.cancellationReason.trim().slice(0, 120);
  }
  if (updates.cancellationNote !== undefined) {
    clean.cancellationNote = updates.cancellationNote.trim().slice(0, 300);
  }
  if (updates.pickupTime !== undefined) clean.pickupTime = updates.pickupTime.trim().slice(0, 40);
  if (updates.notes !== undefined) clean.notes = updates.notes.trim().slice(0, 300);

  try {
    await updateDoc(doc(db, 'orders', orderId), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeOrder(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'orders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function markNotificationRead(id: string): Promise<void> {
  const path = `adminNotifications/${id}`;
  try {
    await updateDoc(doc(db, 'adminNotifications', id), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markAllNotificationsRead(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const batch = writeBatch(db);
  for (const id of ids.slice(0, 100)) {
    batch.update(doc(db, 'adminNotifications', id), { read: true });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'adminNotifications');
  }
}

// ---------------------------------------------------------------------------
// Reservation mutations
// ---------------------------------------------------------------------------

export interface CreateReservationInput {
  ownerId: string;
  guestName: string;
  phone: string;
  date: string;
  timeSlot: string;
  guests: number;
  seating: SeatingZone;
  notes: string;
  preOrderItems: LineItem[];
}

export async function createReservation(
  input: CreateReservationInput
): Promise<ReservationRecord> {
  const reservationId = sanitizeId('TBL');
  const path = `reservations/${reservationId}`;
  const preOrderItems = sanitizeLineItems(input.preOrderItems);
  const preOrderTotal = preOrderItems.reduce((sum, it) => sum + it.price * it.quantity, 0);
  const guests = Math.max(1, Math.min(50, Math.round(Number(input.guests) || 2)));

  const payload = {
    reservationId,
    ownerId: input.ownerId,
    guestName: input.guestName.trim().slice(0, 100),
    phone: input.phone.trim().slice(0, 20),
    date: input.date.trim().slice(0, 20),
    timeSlot: input.timeSlot.trim().slice(0, 20),
    guests,
    seating: input.seating,
    notes: input.notes.trim().slice(0, 300),
    preOrderItems,
    preOrderTotal,
    status: 'Confirmed' as ReservationStatus,
    cancellationReason: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'reservations', reservationId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  const now = Date.now();
  return {
    ...payload,
    createdAtMs: now,
    updatedAtMs: now,
    createdAtLabel: formatShortDate(now),
  };
}

export async function updateReservationFields(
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
): Promise<void> {
  const path = `reservations/${reservationId}`;
  const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.status !== undefined) clean.status = updates.status;
  if (updates.seating !== undefined) clean.seating = updates.seating;
  if (updates.timeSlot !== undefined) clean.timeSlot = updates.timeSlot.trim().slice(0, 20);
  if (updates.date !== undefined) clean.date = updates.date.trim().slice(0, 20);
  if (updates.guests !== undefined) {
    clean.guests = Math.max(1, Math.min(50, Math.round(updates.guests)));
  }
  if (updates.notes !== undefined) clean.notes = updates.notes.trim().slice(0, 300);
  if (updates.cancellationReason !== undefined) {
    clean.cancellationReason = updates.cancellationReason.trim().slice(0, 160);
  }

  try {
    await updateDoc(doc(db, 'reservations', reservationId), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeReservation(reservationId: string): Promise<void> {
  const path = `reservations/${reservationId}`;
  try {
    await deleteDoc(doc(db, 'reservations', reservationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Menu Categories & Menu Items CRUD (live Firestore)
// ---------------------------------------------------------------------------

export async function saveMenuCategory(
  category: MenuCategory,
  uid: string,
  existsInFirestore: boolean
): Promise<void> {
  const path = `menuCategories/${category.id}`;
  const payload = {
    id: category.id,
    name: category.name.trim().slice(0, 60),
    tagline: category.tagline.trim().slice(0, 200),
    sortOrder: Math.max(0, Math.round(Number(category.sortOrder) || 0)),
    ...(category.image ? { image: category.image.trim().slice(0, 300) } : {}),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  try {
    if (existsInFirestore) {
      await updateDoc(doc(db, 'menuCategories', category.id), payload);
    } else {
      await setDoc(doc(db, 'menuCategories', category.id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existsInFirestore ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function deleteMenuCategoryDoc(categoryId: string): Promise<void> {
  const path = `menuCategories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'menuCategories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveMenuItem(
  item: MenuItem,
  uid: string,
  existsInFirestore: boolean
): Promise<void> {
  const path = `menuItems/${item.id}`;
  const cleanBase = {
    categoryId: item.categoryId,
    name: item.name.trim().slice(0, 80),
    description: item.description.trim().slice(0, 240),
    price: Math.max(0, Math.min(25000, Math.round(Number(item.price) || 0))),
    dietary: item.dietary,
    spice: item.spice,
    signature: Boolean(item.signature),
    inStock: Boolean(item.inStock),
    available: Boolean(item.inStock),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  try {
    if (existsInFirestore) {
      await updateDoc(doc(db, 'menuItems', item.id), cleanBase);
    } else {
      await setDoc(doc(db, 'menuItems', item.id), {
        id: item.id,
        ...cleanBase,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existsInFirestore ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function deleteMenuItemDoc(itemId: string): Promise<void> {
  const path = `menuItems/${itemId}`;
  try {
    await deleteDoc(doc(db, 'menuItems', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Explicitly imports the 7 storefront categories and 77 dishes into Firestore
 * when an admin confirms the menu collections are empty.
 */
export async function importStorefrontMenuToFirestore(uid: string): Promise<void> {
  const batch = writeBatch(db);
  MENU_CATEGORIES.forEach((cat, idx) => {
    batch.set(doc(db, 'menuCategories', cat.id), {
      id: cat.id,
      name: cat.name,
      tagline: cat.tagline,
      sortOrder: idx,
      updatedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  for (const item of BASELINE_MENU_ITEMS) {
    batch.set(doc(db, 'menuItems', item.id), {
      id: item.id,
      categoryId: item.categoryId,
      name: item.name,
      description: item.description,
      price: item.price,
      dietary: item.dietary,
      spice: item.spice,
      signature: Boolean(item.signature),
      inStock: true,
      available: true,
      updatedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'menuCategories/menuItems');
  }
}

// ---------------------------------------------------------------------------
// Settings & Admins
// ---------------------------------------------------------------------------

export async function saveSettings(settings: RestaurantSettings, uid: string): Promise<void> {
  const path = 'settings/primary';
  const payload = {
    id: 'primary',
    restaurantName: settings.restaurantName.trim().slice(0, 80),
    tagline: settings.tagline.trim().slice(0, 140),
    phone: settings.phone.trim().slice(0, 24),
    address: settings.address.trim().slice(0, 200),
    mapsUrl: settings.mapsUrl.trim().slice(0, 300),
    openingTime: settings.openingTime.trim().slice(0, 16),
    closingTime: settings.closingTime.trim().slice(0, 16),
    gstPercent: Math.max(0, Math.min(28, Number(settings.gstPercent) || 0)),
    packagingFee: Math.max(0, Math.min(500, Math.round(Number(settings.packagingFee) || 0))),
    acceptingOrders: Boolean(settings.acceptingOrders),
    acceptingReservations: Boolean(settings.acceptingReservations),
    indoorAcTables: Math.max(0, Math.min(100, Math.round(Number(settings.indoorAcTables) || 0))),
    familyBoothTables: Math.max(
      0,
      Math.min(100, Math.round(Number(settings.familyBoothTables) || 0))
    ),
    privateDiningTables: Math.max(
      0,
      Math.min(50, Math.round(Number(settings.privateDiningTables) || 0))
    ),
    windowTables: Math.max(0, Math.min(50, Math.round(Number(settings.windowTables) || 0))),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'settings', 'primary'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function addAdminUser(input: AdminUserRecord): Promise<void> {
  const uid = input.uid.trim();
  const path = `admins/${uid}`;
  try {
    await setDoc(doc(db, 'admins', uid), {
      uid,
      email: input.email.trim().slice(0, 120),
      name: input.name.trim().slice(0, 100),
      role: input.role,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminUser(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
