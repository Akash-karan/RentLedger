import React, { useState, useEffect, useMemo, useCallback, useRef, Suspense, lazy } from 'react';
import { Navbar } from './components/Layout/Navbar';
import { DashboardView } from './components/Dashboard/DashboardView';
import { HouseManagement } from './components/Houses/HouseManagement';
import { PropertyFormView } from './components/Houses/PropertyFormView';
import { RecordPaymentModal } from './components/Payments/RecordPaymentModal';
import { SettingsView } from './components/Settings/SettingsView';
import { AuthModal } from './components/Auth/AuthModal';
import { OnboardingModal } from './components/Auth/OnboardingModal';
import { ResetPasswordModal } from './components/Auth/ResetPasswordModal';
import { ErrorBoundary } from './components/Common/ErrorBoundary';
import { House, Payment, CurrencySymbol, getUserDisplayName, isActivePayment } from './types';
import { storageService } from './services/storageService';
import { supabaseService } from './services/supabaseService';
import { supabase, isSupabaseConfigured, initialAuthUrlError } from './services/supabaseClient';
import { AppUser, OwnerProfile, authService } from './services/authService';
import { analyticsService } from './services/analyticsService';
import { currencyService } from './services/currencyService';
import { Toaster, toast } from './components/Common/Toast';

const LandingView = lazy(() => import('./components/Landing/LandingView').then((m) => ({ default: m.LandingView })));
const PaymentHistory = lazy(() => import('./components/Payments/PaymentHistory').then((m) => ({ default: m.PaymentHistory })));
const AnalyticsView = lazy(() => import('./components/Analytics/AnalyticsView').then((m) => ({ default: m.AnalyticsView })));

const APP_TABS = ['dashboard', 'houses', 'add-property', 'history', 'analytics', 'settings'];
const cloud = isSupabaseConfigured();

const getSavedActiveTab = (): string => {
  try {
    const saved = sessionStorage.getItem('rentledger_active_tab');
    if (saved && APP_TABS.includes(saved)) return saved;
  } catch {}
  return 'dashboard';
};

const errorMessage = (err: unknown, fallback: string): string =>
  err instanceof Error && err.message ? err.message : fallback;

const ViewFallback = () => (
  <div className="py-24 text-center text-xs font-semibold text-slate-400 dark:text-zinc-500">Loading...</div>
);

export function App() {
  const [user, setUser] = useState<AppUser | null>(() => (cloud ? null : authService.getDemoUser()));
  const [authReady, setAuthReady] = useState(!cloud);
  const [activeTab, setActiveTabState] = useState<string>(getSavedActiveTab);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('rentledger_theme');
      return saved !== null ? saved === 'dark' : true;
    } catch {
      return true;
    }
  });

  const [houses, setHouses] = useState<House[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [dataStatus, setDataStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [currency, setCurrencyState] = useState<CurrencySymbol>('₹');

  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isRecoveryOpen, setIsRecoveryOpen] = useState(false);
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);
  const [preselectedHouseId, setPreselectedHouseId] = useState<string | undefined>(undefined);
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);

  const loadSeq = useRef(0);
  const userId = user?.id;
  const userEmail = user?.email || '';

  const setActiveTab = (tab: string) => {
    setActiveTabState(tab);
    try {
      sessionStorage.setItem('rentledger_active_tab', tab);
    } catch {}
  };

  // Theme
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDarkMode);
    root.classList.toggle('light', !isDarkMode);
    try {
      localStorage.setItem('rentledger_theme', isDarkMode ? 'dark' : 'light');
    } catch {}
  }, [isDarkMode]);

  // One-time cleanup, exchange rates, and errors returned from auth email links
  useEffect(() => {
    authService.purgeLegacyBrowserSecrets();
    currencyService.fetchLiveRates();
    if (initialAuthUrlError) {
      toast.show(initialAuthUrlError, 'error', 7000);
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, []);

  // Supabase session: only verified accounts get in
  useEffect(() => {
    if (!cloud) return;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setIsRecoveryOpen(true);

      const sessionUser = session?.user ?? null;
      if (sessionUser && !sessionUser.email_confirmed_at) {
        // Supabase calls must not run inside this callback.
        setTimeout(() => supabase.auth.signOut({ scope: 'local' }), 0);
        toast.show('Please verify your email address, then sign in.', 'info', 6000);
        setUser(null);
      } else {
        setUser((prev) =>
          prev && sessionUser && prev.id === sessionUser.id && prev.updated_at === sessionUser.updated_at ? prev : sessionUser,
        );
      }
      setAuthReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Route into the app on sign-in, back to landing on sign-out
  useEffect(() => {
    if (user) {
      setIsAuthOpen(false);
      if (!APP_TABS.includes(activeTab)) setActiveTab('dashboard');
    } else if (authReady) {
      setHouses([]);
      setPayments([]);
      setDataStatus('idle');
    }
  }, [userId, authReady]);

  /** Uploads properties stored only in this browser by earlier versions of the app. */
  const migrateLegacyLocalData = async (uid: string, email: string) => {
    const flag = `rentledger_migrated_v5_${uid}`;
    if (!email || localStorage.getItem(flag)) return;

    const legacyHouses = storageService.getHouses(email).filter((h) => h.isOwner !== false && !h.userRole);
    const legacyPayments = storageService.getPayments(email);
    let moved = 0;
    for (const house of legacyHouses) {
      await supabaseService.importData([house], legacyPayments.filter((p) => p.houseId === house.id));
      moved++;
      // Persist progress so a retry never uploads the same property twice.
      storageService.saveHouses(storageService.getHouses(email).filter((h) => h.id !== house.id), email);
    }
    storageService.clearLegacyData(email);
    localStorage.setItem(flag, '1');
    if (moved > 0) toast.show(`Moved ${moved} ${moved === 1 ? 'property' : 'properties'} from this device to your account`);
  };

  const loadData = useCallback(async () => {
    if (!userId) return;
    if (!cloud) {
      setHouses(storageService.getHouses(userEmail));
      setPayments(storageService.getPayments(userEmail));
      setDataStatus('ready');
      return;
    }

    const requestId = ++loadSeq.current;
    setDataStatus((s) => (s === 'ready' ? s : 'loading'));
    try {
      await migrateLegacyLocalData(userId, userEmail);
      const data = await supabaseService.fetchAll(userId);
      if (requestId !== loadSeq.current) return;
      setHouses(data.houses);
      setPayments(data.payments);
      storageService.writeCache(userId, data.houses, data.payments);
      setDataStatus('ready');
    } catch (err) {
      if (requestId !== loadSeq.current) return;
      setDataStatus('error');
      toast.show(errorMessage(err, 'Could not load your data.'), 'error', 6000);
    }
  }, [userId, userEmail]);

  useEffect(() => {
    if (!userId) return;
    setCurrencyState(storageService.getCurrency(userEmail));
    if (cloud) {
      const cached = storageService.readCache(userId);
      setHouses(cached?.houses || []);
      setPayments(cached?.payments || []);
      setDataStatus(cached ? 'ready' : 'loading');
    }
    loadData();
  }, [userId]);

  const setCurrency = (c: CurrencySymbol) => {
    setCurrencyState(c);
    storageService.setCurrency(c, userEmail);
  };

  const activePayments = useMemo(() => payments.filter(isActivePayment), [payments]);
  const summaryMetrics = useMemo(
    () => analyticsService.getSummaryMetrics(houses, activePayments),
    [houses, activePayments],
  );

  // ---- Persistence helpers ----

  const saveDemoState = (nextHouses: House[] | null, nextPayments: Payment[] | null) => {
    const ok =
      (nextHouses ? storageService.saveHouses(nextHouses, userEmail) : true) &&
      (nextPayments ? storageService.savePayments(nextPayments, userEmail) : true);
    if (!ok) toast.show('Browser storage is full. Recent changes may not be kept after reload.', 'error', 6000);
  };

  const handleWriteError = (err: unknown, fallback: string) => {
    toast.show(errorMessage(err, fallback), 'error', 6000);
    loadData();
  };

  // ---- House operations (optimistic, then confirmed by the server) ----

  const handleAddHouse = async (houseData: Omit<House, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const newHouse: House = { ...houseData, id: crypto.randomUUID(), createdAt: now, updatedAt: now, isOwner: true };
    const next = [newHouse, ...houses];
    setHouses(next);

    if (!cloud) {
      saveDemoState(next, null);
      toast.show('Property created');
      return;
    }
    try {
      const saved = await supabaseService.saveHouse(newHouse, true);
      setHouses((prev) => prev.map((h) => (h.id === saved.id ? saved : h)));
      toast.show('Property created');
    } catch (err) {
      handleWriteError(err, 'Could not create the property.');
    }
  };

  const handleEditHouse = async (houseData: House) => {
    const updated: House = { ...houseData, updatedAt: new Date().toISOString() };
    const next = houses.map((h) => (h.id === updated.id ? updated : h));
    setHouses(next);

    if (!cloud) {
      saveDemoState(next, null);
      toast.show('Property updated');
      return;
    }
    try {
      const saved = await supabaseService.saveHouse(updated, false);
      setHouses((prev) => prev.map((h) => (h.id === saved.id ? saved : h)));
      toast.show('Property updated');
    } catch (err) {
      handleWriteError(err, 'Could not update the property.');
    }
  };

  const handleDeleteHouse = async (houseId: string) => {
    const house = houses.find((h) => h.id === houseId);
    if (!house) return;
    const nextHouses = houses.filter((h) => h.id !== houseId);
    const nextPayments = payments.filter((p) => p.houseId !== houseId);
    setHouses(nextHouses);
    setPayments(nextPayments);

    if (!cloud) {
      saveDemoState(nextHouses, nextPayments);
      toast.show('Property deleted');
      return;
    }
    try {
      await supabaseService.deleteHouse(house);
      toast.show('Property deleted');
    } catch (err) {
      handleWriteError(err, 'Could not delete the property.');
    }
  };

  // ---- Payment operations ----

  const handleSavePayment = async (paymentData: Omit<Payment, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
    const now = new Date().toISOString();
    const existing = paymentData.id ? payments.find((p) => p.id === paymentData.id) : undefined;
    const actorName = getUserDisplayName(user);
    const payment: Payment = {
      ...paymentData,
      id: existing?.id || crypto.randomUUID(),
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      createdBy: existing?.createdBy || userId,
      createdByName: existing?.createdByName || actorName,
      createdByEmail: existing?.createdByEmail || userEmail || undefined,
      deletedAt: existing?.deletedAt,
      deletedBy: existing?.deletedBy,
      deletedByName: existing?.deletedByName,
      deletedByEmail: existing?.deletedByEmail,
    } as Payment;
    const next = existing ? payments.map((p) => (p.id === payment.id ? payment : p)) : [payment, ...payments];
    setPayments(next);

    if (!cloud) {
      saveDemoState(null, next);
      toast.show(existing ? 'Payment updated' : 'Payment recorded');
      return;
    }
    try {
      await supabaseService.savePayment(payment);
      toast.show(existing ? 'Payment updated' : 'Payment recorded');
    } catch (err) {
      handleWriteError(err, 'Could not save the payment.');
    }
  };

  const handleDeletePayment = async (paymentId: string) => {
    const target = payments.find((p) => p.id === paymentId);
    if (!target || target.deletedAt) return;

    const actorName = getUserDisplayName(user);
    const tombstone: Payment = {
      ...target,
      deletedAt: new Date().toISOString(),
      deletedBy: userId,
      deletedByName: actorName,
      deletedByEmail: userEmail || undefined,
      updatedAt: new Date().toISOString(),
    };
    const next = payments.map((p) => (p.id === paymentId ? tombstone : p));
    setPayments(next);

    if (!cloud) {
      saveDemoState(null, next);
      toast.show('Payment deleted');
      return;
    }
    try {
      const saved = await supabaseService.softDeletePayment(paymentId, {
        id: userId,
        name: actorName,
        email: userEmail,
      });
      setPayments((prev) => prev.map((p) => (p.id === paymentId ? saved : p)));
      toast.show('Payment deleted');
    } catch (err) {
      handleWriteError(err, 'Could not delete the payment.');
    }
  };

  // ---- Account ----

  const handleSignOut = async () => {
    if (cloud) {
      const { error } = await supabase.auth.signOut();
      // Offline: still end the session on this device.
      if (error) await supabase.auth.signOut({ scope: 'local' });
      if (userId) storageService.clearCache(userId);
    } else {
      authService.clearDemoUser();
    }
    try {
      sessionStorage.removeItem('rentledger_active_tab');
    } catch {}
    setUser(null);
    setHouses([]);
    setPayments([]);
    setActiveTabState('dashboard');
  };

  const handleSaveProfile = async (profile: OwnerProfile) => {
    if (!user) return;
    const updated = await authService.saveProfile(user, profile);
    setUser(updated);
  };

  const handleImportData = async (json: string) => {
    const parsed = storageService.parseImport(json);
    if (parsed.houses.length === 0) throw new Error('No properties found in this backup.');

    if (cloud) {
      const result = await supabaseService.importData(parsed.houses, parsed.payments);
      await loadData();
      toast.show(`Imported ${result.houses} properties and ${result.payments} payments`);
    } else {
      const idMap = new Map(parsed.houses.map((h) => [h.id, crypto.randomUUID()]));
      const newHouses = parsed.houses.map((h) => ({ ...h, id: idMap.get(h.id)!, isOwner: true }));
      const newPayments = parsed.payments.map((p) => ({ ...p, id: crypto.randomUUID(), houseId: idMap.get(p.houseId)! }));
      const nextHouses = [...newHouses, ...houses];
      const nextPayments = [...newPayments, ...payments];
      setHouses(nextHouses);
      setPayments(nextPayments);
      saveDemoState(nextHouses, nextPayments);
      toast.show(`Imported ${newHouses.length} properties and ${newPayments.length} payments`);
    }
    if (parsed.currency) setCurrency(parsed.currency);
  };

  const handleOpenRecordPayment = (houseId?: string) => {
    setEditingPayment(null);
    setPreselectedHouseId(houseId);
    setIsRecordPaymentOpen(true);
  };

  const handleEditPaymentFromHistory = (payment: Payment) => {
    if (payment.deletedAt) {
      toast.show('Deleted records cannot be edited.', 'info');
      return;
    }
    setEditingPayment(payment);
    setIsRecordPaymentOpen(true);
  };

  const handleExportCSV = () => {
    const url = URL.createObjectURL(new Blob([storageService.exportCSV(houses, activePayments)], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `Rento_Ledger_${new Date().toISOString().substring(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.show('CSV exported');
  };

  const showLanding = !user || activeTab === 'landing';
  const showDataPlaceholder = Boolean(user) && houses.length === 0 && (dataStatus === 'loading' || dataStatus === 'error');
  const needsOnboarding = Boolean(user) && !isRecoveryOpen && !authService.isProfileComplete(user);

  if (!authReady) {
    return <div className="min-h-screen bg-slate-50 dark:bg-black" aria-busy="true" />;
  }

  return (
    <div className={`min-h-screen ${isDarkMode ? 'dark' : ''} bg-slate-50 dark:bg-black text-slate-900 dark:text-zinc-100 transition-colors duration-200`}>
      
      <Navbar
        activeTab={showLanding ? 'landing' : activeTab}
        setActiveTab={setActiveTab}
        isDarkMode={isDarkMode}
        setIsDarkMode={setIsDarkMode}
        currency={currency}
        setCurrency={setCurrency}
        userEmail={user?.email}
        currentUser={user}
        onOpenAuth={() => setIsAuthOpen(true)}
        onSignOut={handleSignOut}
      />

      <ErrorBoundary>
        <Suspense fallback={<ViewFallback />}>
          {showLanding ? (
            <LandingView
              onOpenAuth={() => setIsAuthOpen(true)}
              currency={currency}
              isDarkMode={isDarkMode}
            />
          ) : (
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-8">
              {showDataPlaceholder && activeTab !== 'settings' && activeTab !== 'add-property' ? (
                <div className="py-24 text-center space-y-3">
                  {dataStatus === 'loading' ? (
                    <p className="text-xs font-semibold text-slate-400 dark:text-zinc-500">Loading your properties...</p>
                  ) : (
                    <>
                      <p className="text-sm font-semibold text-slate-600 dark:text-zinc-300">We couldn't load your data.</p>
                      <button
                        type="button"
                        onClick={() => loadData()}
                        className="btn-primary text-xs py-2 px-4 font-bold cursor-pointer"
                      >
                        Try again
                      </button>
                    </>
                  )}
                </div>
              ) : (
                <>
                  {activeTab === 'dashboard' && (
                    <DashboardView
                      houses={houses}
                      payments={activePayments}
                      summary={summaryMetrics}
                      currency={currency}
                      onOpenRecordPayment={handleOpenRecordPayment}
                      onOpenAddHouse={() => setActiveTab('add-property')}
                      onNavigateTab={setActiveTab}
                    />
                  )}

                  {activeTab === 'houses' && (
                    <HouseManagement
                      houses={houses}
                      currency={currency}
                      currentUser={user ? { id: user.id, email: userEmail } : null}
                      onAddHouse={handleAddHouse}
                      onEditHouse={handleEditHouse}
                      onDeleteHouse={handleDeleteHouse}
                      onRecordPayment={(hId) => handleOpenRecordPayment(hId)}
                      onRefreshData={loadData}
                    />
                  )}

                  {activeTab === 'add-property' && (
                    <PropertyFormView
                      initialHouse={null}
                      currency={currency}
                      onSaveHouse={(data) => {
                        handleAddHouse(data);
                        setActiveTab('houses');
                      }}
                      onCancel={() => setActiveTab('houses')}
                    />
                  )}

                  {activeTab === 'history' && (
                    <PaymentHistory
                      payments={payments}
                      houses={houses}
                      currency={currency}
                      onEditPayment={handleEditPaymentFromHistory}
                      onDeletePayment={handleDeletePayment}
                      onExportCSV={handleExportCSV}
                    />
                  )}

                  {activeTab === 'analytics' && (
                    <AnalyticsView
                      houses={houses}
                      payments={activePayments}
                      currency={currency}
                    />
                  )}

                  {activeTab === 'settings' && (
                    <SettingsView
                      user={user}
                      houses={houses}
                      payments={activePayments}
                      currency={currency}
                      onOpenAuth={() => setIsAuthOpen(true)}
                      onSignOut={handleSignOut}
                      onSaveProfile={handleSaveProfile}
                      onImportData={handleImportData}
                    />
                  )}
                </>
              )}
            </main>
          )}
        </Suspense>
      </ErrorBoundary>

      <RecordPaymentModal
        isOpen={isRecordPaymentOpen}
        onClose={() => setIsRecordPaymentOpen(false)}
        houses={houses}
        payments={activePayments}
        currency={currency}
        initialHouseId={preselectedHouseId}
        initialPayment={editingPayment}
        onSavePayment={handleSavePayment}
      />

      <AuthModal
        isOpen={isAuthOpen && !user}
        onClose={() => setIsAuthOpen(false)}
        onDemoSignIn={(demoUser) => {
          setUser(demoUser);
          setActiveTab('dashboard');
        }}
      />

      {isRecoveryOpen && (
        <ResetPasswordModal
          onDone={() => {
            setIsRecoveryOpen(false);
            toast.show('Password updated');
          }}
        />
      )}

      {needsOnboarding && user && (
        <OnboardingModal user={user} onComplete={handleSaveProfile} />
      )}

      <Toaster />

    </div>
  );
}
