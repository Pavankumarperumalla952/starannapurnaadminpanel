import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { AlertCircle } from 'lucide-react';
import {
  AdminNotificationRecord,
  AdminUserRecord,
  LineItem,
  MenuCategory,
  MenuItem,
  NavView,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  ReservationRecord,
  ReservationStatus,
  RestaurantSettings,
  SeatingZone,
} from './types';
import { DEFAULT_SETTINGS, getTodayISO } from './lib/constants';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, googleProvider } from './lib/firebase';
import {
  addAdminUser,
  checkIsAdminDoc,
  createOrder,
  createReservation,
  deleteMenuCategoryDoc,
  deleteMenuItemDoc,
  fetchAdmins,
  fetchSettings,
  importStorefrontMenuToFirestore,
  markAllNotificationsRead,
  markNotificationRead,
  removeAdminUser,
  removeOrder,
  removeReservation,
  saveMenuCategory,
  saveMenuItem,
  saveSettings,
  subscribeAdminNotifications,
  subscribeMenuCategories,
  subscribeMenuItems,
  subscribeOrders,
  subscribeReservations,
  updateOrderFields,
  updateReservationFields,
} from './lib/firestoreService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGate } from './components/AuthGate';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { OverviewView } from './components/OverviewView';
import { OrdersView } from './components/OrdersView';
import { ReservationsView } from './components/ReservationsView';
import { MenuView } from './components/MenuView';
import { CustomersView } from './components/CustomersView';
import { SettingsView } from './components/SettingsView';

function AdminWorkspace() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingRole, setCheckingRole] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('sa_admin_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [activeView, setActiveView] = useState<NavView>('overview');
  const [mobileOpen, setMobileOpen] = useState(false);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [notifications, setNotifications] = useState<AdminNotificationRecord[]>([]);
  const [settings, setSettings] = useState<RestaurantSettings>(DEFAULT_SETTINGS);
  const [admins, setAdmins] = useState<AdminUserRecord[]>([]);

  const [loadingData, setLoadingData] = useState(false);
  const [syncErrors, setSyncErrors] = useState<Record<string, string>>({});
  const [importingMenu, setImportingMenu] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [showOrderModal, setShowOrderModal] = useState(false);
  const [showResModal, setShowResModal] = useState(false);
  const [showAddDishModal, setShowAddDishModal] = useState(false);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  const recordSyncError = useCallback((key: string, message: string) => {
    setSyncErrors((prev) => ({ ...prev, [key]: message }));
  }, []);

  const clearSyncError = useCallback((key: string) => {
    setSyncErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('sa_admin_theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError('');
      if (!nextUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }
      setCheckingRole(true);
      try {
        const isOwnerEmail =
          nextUser.emailVerified && nextUser.email === BOOTSTRAPPED_ADMIN_EMAIL;
        if (isOwnerEmail) {
          setIsAdmin(true);
        } else {
          const allowed = await checkIsAdminDoc(nextUser.uid);
          setIsAdmin(allowed);
        }
      } catch {
        setIsAdmin(false);
      } finally {
        setCheckingRole(false);
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  const loadConfig = useCallback(async () => {
    if (!user || !isAdmin) return;
    setLoadingData(true);
    try {
      const [cfg, admList] = await Promise.all([fetchSettings(), fetchAdmins()]);
      setSettings(cfg);
      setAdmins(admList);
    } finally {
      setLoadingData(false);
    }
  }, [user, isAdmin]);

  // Attach real-time Firestore listeners for all 5 collections on the target database
  useEffect(() => {
    if (!authReady || !user || !isAdmin) return;

    void loadConfig();

    const unsubOrders = subscribeOrders(
      (rows) => {
        setOrders(rows);
        clearSyncError('orders');
      },
      (err) => recordSyncError('orders', err)
    );

    const unsubReservations = subscribeReservations(
      (rows) => {
        setReservations(rows);
        clearSyncError('reservations');
      },
      (err) => recordSyncError('reservations', err)
    );

    const unsubCategories = subscribeMenuCategories(
      (rows) => {
        setCategories(rows);
        clearSyncError('menuCategories');
      },
      (err) => recordSyncError('menuCategories', err)
    );

    const unsubMenuItems = subscribeMenuItems(
      (rows) => {
        setMenuItems(rows);
        clearSyncError('menuItems');
      },
      (err) => recordSyncError('menuItems', err)
    );

    const unsubNotifications = subscribeAdminNotifications(
      (rows) => {
        setNotifications(rows);
        clearSyncError('adminNotifications');
      },
      (err) => recordSyncError('adminNotifications', err)
    );

    return () => {
      unsubOrders();
      unsubReservations();
      unsubCategories();
      unsubMenuItems();
      unsubNotifications();
    };
  }, [authReady, user, isAdmin, loadConfig, recordSyncError, clearSyncError]);

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setOrders([]);
    setReservations([]);
    setCategories([]);
    setMenuItems([]);
    setNotifications([]);
    setAdmins([]);
    setSyncErrors({});
  };

  const handleCreateOrder = async (input: {
    customerName: string;
    phone: string;
    pickupTime: string;
    notes: string;
    items: LineItem[];
    paymentMethod: PaymentMethod;
  }) => {
    if (!user) return;
    const created = await createOrder({
      ...input,
      ownerId: user.uid,
      gstPercent: settings.gstPercent,
      packagingFee: settings.packagingFee,
    });
    notify(`Order ${created.orderId} created.`);
  };

  const handleUpdateOrder = async (
    orderId: string,
    updates: Partial<{
      status: OrderStatus;
      cancellationReason: string;
      cancellationNote: string;
    }>
  ) => {
    try {
      await updateOrderFields(orderId, updates);
      notify(`Order ${orderId} updated.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update order.');
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    try {
      await removeOrder(orderId);
      notify(`Order ${orderId} removed.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to delete order.');
    }
  };

  const handleMarkNotificationRead = async (id: string) => {
    try {
      await markNotificationRead(id);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to mark notification read.');
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
    try {
      await markAllNotificationsRead(unreadIds);
      notify('All notifications marked as read.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update notifications.');
    }
  };

  const handleCreateReservation = async (input: {
    guestName: string;
    phone: string;
    date: string;
    timeSlot: string;
    guests: number;
    seating: SeatingZone;
    notes: string;
    preOrderItems: [];
  }) => {
    if (!user) return;
    const created = await createReservation({
      ...input,
      ownerId: user.uid,
    });
    notify(`Reservation ${created.reservationId} confirmed.`);
  };

  const handleUpdateReservation = async (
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
  ) => {
    try {
      await updateReservationFields(reservationId, updates);
      notify(`Reservation ${reservationId} updated.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update reservation.');
    }
  };

  const handleDeleteReservation = async (reservationId: string) => {
    try {
      await removeReservation(reservationId);
      notify(`Reservation ${reservationId} deleted.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to delete reservation.');
    }
  };

  const handleSaveMenuItem = async (item: MenuItem, isUpdate: boolean) => {
    if (!user) return;
    await saveMenuItem(item, user.uid, isUpdate);
    notify(`${item.name} saved.`);
  };

  const handleDeleteMenuItem = async (itemId: string) => {
    try {
      await deleteMenuItemDoc(itemId);
      notify('Menu item deleted.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to delete menu item.');
    }
  };

  const handleSaveCategory = async (category: MenuCategory, isUpdate: boolean) => {
    if (!user) return;
    await saveMenuCategory(category, user.uid, isUpdate);
    notify(`Category ${category.name} saved.`);
  };

  const handleDeleteCategory = async (categoryId: string) => {
    try {
      await deleteMenuCategoryDoc(categoryId);
      notify('Category deleted.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to delete category.');
    }
  };

  const handleImportMenu = async () => {
    if (!user) return;
    setImportingMenu(true);
    try {
      await importStorefrontMenuToFirestore(user.uid);
      notify('Imported 7 categories and 77 dishes into Firestore.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to import menu.');
    } finally {
      setImportingMenu(false);
    }
  };

  const handleSaveSettings = async (next: RestaurantSettings) => {
    if (!user) return;
    try {
      await saveSettings(next, user.uid);
      setSettings(next);
      notify('Restaurant settings updated.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save settings.');
    }
  };

  const handleAddAdmin = async (admin: AdminUserRecord) => {
    await addAdminUser(admin);
    setAdmins((prev) => [...prev.filter((a) => a.uid !== admin.uid), admin]);
    notify(`${admin.name} added to admin team.`);
  };

  const handleRemoveAdmin = async (uid: string) => {
    await removeAdminUser(uid);
    setAdmins((prev) => prev.filter((a) => a.uid !== uid));
    notify('Admin access revoked.');
  };

  if (!authReady || checkingRole) {
    return (
      <div className="relative min-h-screen bg-[#FBF7F0] dark:bg-[#140D08] flex items-center justify-center overflow-hidden">
        <img
          src="/assets/aistudio/Screenshot_2026-12-22_225529_d75364f6.png"
          alt=""
          aria-hidden="true"
          className="fixed inset-0 w-full h-full object-cover pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="fixed inset-0 bg-[#FBF7F0]/80 dark:bg-[#140D08]/82 pointer-events-none"
        />
        <p className="relative z-10 font-display text-2xl font-semibold text-[#26150B] dark:text-[#F6EEDF]">
          Star Annapurna
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthGate
        mode="sign-in"
        loading={authBusy}
        error={authError}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />
    );
  }

  if (!isAdmin) {
    return (
      <AuthGate
        mode="unauthorized"
        loading={false}
        error=""
        userEmail={user.email}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />
    );
  }

  const today = getTodayISO();
  const pendingOrdersCount = orders.filter(
    (o) =>
      o.status === 'Placed' ||
      o.status === 'Confirmed' ||
      o.status === 'Preparing' ||
      o.status === 'Ready'
  ).length;
  const todayBookingsCount = reservations.filter(
    (r) => r.date === today && (r.status === 'Confirmed' || r.status === 'Seated')
  ).length;
  const isOwner = user.emailVerified && user.email === BOOTSTRAPPED_ADMIN_EMAIL;
  const errorEntries = Object.entries(syncErrors);

  let primaryActionLabel: string | undefined;
  let onPrimaryAction: (() => void) | undefined;
  if (activeView === 'overview' || activeView === 'orders') {
    primaryActionLabel = 'New Order';
    onPrimaryAction = () => {
      setActiveView('orders');
      setShowOrderModal(true);
    };
  } else if (activeView === 'reservations') {
    primaryActionLabel = 'New Booking';
    onPrimaryAction = () => setShowResModal(true);
  } else if (activeView === 'menu') {
    primaryActionLabel = 'Add Dish';
    onPrimaryAction = () => setShowAddDishModal(true);
  }

  return (
    <div className="relative min-h-screen flex bg-[#FBF7F0] dark:bg-[#140D08] text-[#2B190E] dark:text-[#F6EEDF]">
      {/* Fixed full-viewport Star Annapurna interior background photo */}
      <img
        src="/assets/aistudio/Screenshot_2026-12-22_225529_d75364f6.png"
        alt=""
        aria-hidden="true"
        className="fixed inset-0 w-full h-full object-cover object-center pointer-events-none select-none z-0"
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-gradient-to-br from-[#FBF7F0]/86 via-[#FBF7F0]/80 to-[#F6EEDF]/84 dark:from-[#140D08]/88 dark:via-[#140D08]/82 dark:to-[#1C120B]/88 pointer-events-none z-0"
      />

      <div className="relative z-10 flex w-full min-h-screen">
        <Sidebar
          activeView={activeView}
          onSelect={setActiveView}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((v) => !v)}
          userEmail={user.email ?? ''}
          userName={user.displayName ?? 'Restaurant Manager'}
          onSignOut={handleSignOut}
          pendingOrdersCount={pendingOrdersCount}
          todayBookingsCount={todayBookingsCount}
        />

        <div className="flex-1 min-w-0 flex flex-col">
          <TopBar
            activeView={activeView}
            onOpenMobile={() => setMobileOpen(true)}
            onRefresh={() => void loadConfig()}
            refreshing={loadingData}
            primaryActionLabel={primaryActionLabel}
            onPrimaryAction={onPrimaryAction}
          />

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto space-y-6">
            {errorEntries.length > 0 && (
              <div
                role="alert"
                className="p-4 rounded-xl bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#9B3B2E]/40 text-xs text-[#9B3B2E] dark:text-[#FCA5A5] space-y-1.5"
              >
                <div className="flex items-center gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Firestore sync permission or connection error</span>
                </div>
                {errorEntries.map(([col, msg]) => (
                  <p key={col} className="font-mono break-words opacity-90">
                    {msg}
                  </p>
                ))}
              </div>
            )}

            {activeView === 'overview' && (
              <OverviewView
                orders={orders}
                reservations={reservations}
                notifications={notifications}
                menuItems={menuItems}
                categoriesCount={categories.length}
                settings={settings}
                darkMode={darkMode}
                onNavigate={setActiveView}
                onAdvanceOrder={(id, status) => void handleUpdateOrder(id, { status })}
                onSeatReservation={(id) =>
                  void handleUpdateReservation(id, { status: 'Seated' })
                }
                onMarkNotificationRead={(id) => void handleMarkNotificationRead(id)}
                onMarkAllNotificationsRead={() => void handleMarkAllNotificationsRead()}
              />
            )}
            {activeView === 'orders' && (
              <OrdersView
                orders={orders}
                menuItems={menuItems}
                settings={settings}
                showCreateModal={showOrderModal}
                onCloseCreateModal={() => setShowOrderModal(false)}
                onCreateOrder={handleCreateOrder}
                onUpdateOrder={handleUpdateOrder}
                onDeleteOrder={handleDeleteOrder}
              />
            )}
            {activeView === 'reservations' && (
              <ReservationsView
                reservations={reservations}
                settings={settings}
                showCreateModal={showResModal}
                onCloseCreateModal={() => setShowResModal(false)}
                onCreateReservation={handleCreateReservation}
                onUpdateReservation={handleUpdateReservation}
                onDeleteReservation={handleDeleteReservation}
              />
            )}
            {activeView === 'menu' && (
              <MenuView
                categories={categories}
                menuItems={menuItems}
                showAddModal={showAddDishModal}
                importingMenu={importingMenu}
                onCloseAddModal={() => setShowAddDishModal(false)}
                onSaveItem={handleSaveMenuItem}
                onDeleteItem={handleDeleteMenuItem}
                onSaveCategory={handleSaveCategory}
                onDeleteCategory={handleDeleteCategory}
                onImportMenu={handleImportMenu}
              />
            )}
            {activeView === 'customers' && (
              <CustomersView orders={orders} reservations={reservations} />
            )}
            {activeView === 'settings' && (
              <SettingsView
                settings={settings}
                admins={admins}
                isOwner={isOwner}
                onSaveSettings={handleSaveSettings}
                onAddAdmin={handleAddAdmin}
                onRemoveAdmin={handleRemoveAdmin}
              />
            )}
          </main>
        </div>
      </div>

      {/* Subtle transient feedback toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-[#26150B] dark:bg-[#D9AC54] text-[#FFFDF8] dark:text-[#26150B] text-xs font-medium shadow-lg no-print"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AdminWorkspace />
    </ErrorBoundary>
  );
}
