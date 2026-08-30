import React, { useState, useEffect, useMemo } from 'react';
import { Navbar } from './components/Layout/Navbar';
import { LandingView } from './components/Landing/LandingView';
import { DashboardView } from './components/Dashboard/DashboardView';
import { HouseManagement } from './components/Houses/HouseManagement';
import { PropertyFormView } from './components/Houses/PropertyFormView';
import { RecordPaymentModal } from './components/Payments/RecordPaymentModal';
import { PaymentHistory } from './components/Payments/PaymentHistory';
import { AnalyticsView } from './components/Analytics/AnalyticsView';
import { SettingsView } from './components/Settings/SettingsView';
import { AuthModal } from './components/Auth/AuthModal';
import { OnboardingModal } from './components/Auth/OnboardingModal';
import { AcceptInviteModal } from './components/Houses/AcceptInviteModal';
import { House, Payment, CurrencySymbol } from './types';
import { storageService } from './services/storageService';
import { supabaseService } from './services/supabaseService';
import { supabase, isSupabaseConfigured } from './services/supabaseClient';
import { analyticsService } from './services/analyticsService';
import { currencyService } from './services/currencyService';
import { shareService } from './services/shareService';

import { Toaster, toast } from './components/Common/Toast';

import { extractUserFullName } from './types';

const isProfileComplete = (user: any) => {
  if (!user) return false;
  try {
    const saved = localStorage.getItem('rentledger_owner_profile_v1');
    if (!saved) return false;
    const parsed = JSON.parse(saved);
    return Boolean(parsed.name && parsed.name.trim().length > 0 && parsed.phone && parsed.phone.trim().length > 0);
  } catch {
    return false;
  }
};

const getInitialUser = (): any => {
  try {
    const sbKey = Object.keys(localStorage).find(k => k.startsWith('sb-') && k.endsWith('-auth-token'));
    if (sbKey) {
      const raw = localStorage.getItem(sbKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.user) return parsed.user;
      }
    }
    const demo = localStorage.getItem('rentledger_demo_user');
    if (demo) return JSON.parse(demo);
  } catch (e) {
    console.warn('Initial user parse warning:', e);
  }
  return null;
};

const getSavedActiveTab = (isLoggedIn: boolean): string => {
  try {
    const saved = sessionStorage.getItem('rentledger_active_tab');
    if (saved && saved !== 'landing') return saved;
  } catch {}
  return isLoggedIn ? 'dashboard' : 'landing';
};

export function App() {
  const initialUser = useMemo(() => getInitialUser(), []);
  const [user, setUser] = useState<any>(initialUser);
  const [activeTab, setActiveTabState] = useState<string>(() => getSavedActiveTab(Boolean(initialUser)));
  const [isDarkMode, setIsDarkMode] = useState<boolean>(true);
  const [currency, setCurrencyState] = useState<CurrencySymbol>(() => storageService.getCurrency(initialUser?.email));

  const setActiveTab = (tab: string | ((prev: string) => string)) => {
    setActiveTabState((prev) => {
      const nextTab = typeof tab === 'function' ? tab(prev) : tab;
      try {
        sessionStorage.setItem('rentledger_active_tab', nextTab);
      } catch {}
      return nextTab;
    });
  };

  const [houses, setHouses] = useState<House[]>(() => storageService.getHouses(initialUser?.email));
  const [payments, setPayments] = useState<Payment[]>(() => storageService.getPayments(initialUser?.email));

  // Auth State
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(false);

  // Invite Token URL State
  const [inviteToken, setInviteToken] = useState<string | null>(null);

  // Modal states
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState<boolean>(false);
  const [preselectedHouseId, setPreselectedHouseId] = useState<string | undefined>(undefined);
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);

  // Detect ?invite_token=... URL param on app launch
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('invite_token');
    if (token) {
      setInviteToken(token);
    }
  }, []);

  // Helper to sync user profile from Google / OAuth metadata
  const syncGoogleUserProfile = (currentUser: any) => {
    if (!currentUser) return;
    const fullName = extractUserFullName(currentUser);
    if (fullName) {
      try {
        const saved = localStorage.getItem('rentledger_owner_profile_v1');
        const parsed = saved ? JSON.parse(saved) : {};
        if (!parsed.name || parsed.name === 'User' || parsed.name !== fullName) {
          parsed.name = fullName;
          parsed.email = currentUser.email || parsed.email;
          localStorage.setItem('rentledger_owner_profile_v1', JSON.stringify(parsed));
        }
      } catch (e) {
        console.error('Failed to sync profile name:', e);
      }
    }
  };

  // Check onboarding & route user into dashboard on login
  useEffect(() => {
    if (user) {
      syncGoogleUserProfile(user);
      if (!isProfileComplete(user)) {
        setShowOnboarding(true);
      } else {
        setShowOnboarding(false);
      }
    } else {
      setShowOnboarding(false);
      setActiveTabState('landing');
    }
  }, [user]);

  const handleOnboardingComplete = (profileData: { name: string; phone: string; email: string; location: string }) => {
    localStorage.setItem('rentledger_owner_profile_v1', JSON.stringify(profileData));
    setShowOnboarding(false);
    setActiveTab('dashboard');
  };

  // Initialize live exchange rates & auth state
  useEffect(() => {
    currencyService.fetchLiveRates();

    const getStoredDemoUser = () => {
      try {
        const saved = localStorage.getItem('rentledger_demo_user');
        return saved ? JSON.parse(saved) : null;
      } catch {
        return null;
      }
    };

    if (isSupabaseConfigured()) {
      supabase.auth.getUser().then(({ data }) => {
        const currentUser = data?.user || getStoredDemoUser();
        if (currentUser) {
          syncGoogleUserProfile(currentUser);
          setUser(currentUser);
        }
      });

      const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
        const currentUser = session?.user ?? getStoredDemoUser();
        if (currentUser) {
          syncGoogleUserProfile(currentUser);
        }

        if (event === 'SIGNED_OUT') {
          localStorage.removeItem('rentledger_demo_user');
          sessionStorage.removeItem('rentledger_active_tab');
          setUser(null);
          setActiveTabState('landing');
        } else if (event === 'SIGNED_IN') {
          setUser(currentUser);
        } else {
          setUser(currentUser);
        }
        loadData();
      });

      return () => {
        authListener.subscription.unsubscribe();
      };
    } else {
      const demoUser = getStoredDemoUser();
      if (demoUser) {
        syncGoogleUserProfile(demoUser);
        setUser(demoUser);
      }
    }
  }, []);

  const handleSignOut = async () => {
    localStorage.removeItem('rentledger_demo_user');
    if (isSupabaseConfigured()) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setActiveTab('landing');
  };

  // Sync dark mode class on HTML document element
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    }
  }, [isDarkMode]);

  // Helper to safely merge local and remote houses without losing unsynced local properties
  const mergeHouses = (local: House[], remote: House[]): House[] => {
    const map = new Map<string, House>();
    remote.forEach((h) => map.set(h.id, h));
    local.forEach((h) => {
      const existing = map.get(h.id);
      if (!existing) {
        map.set(h.id, h);
      } else {
        const localTime = new Date(h.updatedAt || 0).getTime();
        const remoteTime = new Date(existing.updatedAt || 0).getTime();
        if (localTime >= remoteTime) {
          map.set(h.id, h);
        }
      }
    });
    return Array.from(map.values());
  };

  const mergePayments = (local: Payment[], remote: Payment[]): Payment[] => {
    const map = new Map<string, Payment>();
    remote.forEach((p) => map.set(p.id, p));
    local.forEach((p) => {
      const existing = map.get(p.id);
      if (!existing) {
        map.set(p.id, p);
      } else {
        const localTime = new Date(p.updatedAt || 0).getTime();
        const remoteTime = new Date(existing.updatedAt || 0).getTime();
        if (localTime >= remoteTime) {
          map.set(p.id, p);
        }
      }
    });
    return Array.from(map.values());
  };

  // Load initial data (instant local display + silent background Supabase sync)
  const loadData = async () => {
    const userEmail = user?.email;

    // 1. INSTANT 0ms DISPLAY from local cache scoped to this user email
    let localHouses = storageService.getHouses(userEmail);
    let localPayments = storageService.getPayments(userEmail);
    setCurrencyState(storageService.getCurrency(userEmail));

    if (user) {
      localHouses = localHouses.map(h => ({ ...h, isOwner: h.isOwner ?? true }));
    }
    setHouses(localHouses);
    setPayments(localPayments);

    // 2. BACKGROUND HYDRATION (Supabase async sync)
    if (supabaseService.isConfigured()) {
      try {
        if (user) {
          await shareService.syncPendingInvitesForUser(user.id, user.email);
        }
        let baseHouses = await supabaseService.fetchHouses(user?.email);
        let basePayments = await supabaseService.fetchPayments();

        if (user) {
          const shares = await shareService.getSharesForUser(user.id, user.email);
          const shareMap = new Map(shares.map(s => [s.houseId, s]));

          baseHouses = baseHouses.map(h => {
            const share = shareMap.get(h.id);
            if (share && share.ownerUserId !== user.id && share.sharedWithEmail?.toLowerCase() === user.email?.toLowerCase()) {
              return { ...h, userRole: share.role, isOwner: false };
            }
            return { ...h, isOwner: true };
          });
        }

        // Merge to ensure no unsynced local properties/payments are deleted
        const mergedHouses = mergeHouses(localHouses, baseHouses);
        const mergedPayments = mergePayments(localPayments, basePayments);

        setHouses(mergedHouses);
        setPayments(mergedPayments);
        // Save to local cache for instant sub-sequent loads
        storageService.saveHouses(mergedHouses, userEmail);
        storageService.savePayments(mergedPayments, userEmail);
      } catch (err) {
        console.warn('Background sync warning:', err);
      }
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const setCurrency = (c: CurrencySymbol) => {
    setCurrencyState(c);
    storageService.setCurrency(c, user?.email);
  };

  // Summary Metrics
  const summaryMetrics = useMemo(() => {
    return analyticsService.getSummaryMetrics(houses, payments);
  }, [houses, payments]);

  // Handlers for House operations (Optimistic Instant 0ms UI Updates)
  const handleAddHouse = (houseData: Omit<House, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const newHouse: House = {
      ...houseData,
      id: 'house_' + Date.now() + '_' + Math.random().toString(36).substring(2, 8),
      createdAt: now,
      updatedAt: now,
      isOwner: true,
    };

    // 1. Update UI state & local storage instantly
    setHouses((prev) => {
      const updatedList = [newHouse, ...prev.filter(h => h.id !== newHouse.id)];
      storageService.saveHouses(updatedList, user?.email);
      return updatedList;
    });
    toast.show('Property created');

    // 2. Sync to backend asynchronously in background
    supabaseService.saveHouse(newHouse).catch((err) => console.error('Failed to sync house:', err));
  };

  const handleEditHouse = (houseData: House) => {
    const updated: House = { ...houseData, updatedAt: new Date().toISOString() };
    
    // 1. Update UI state & local storage instantly
    setHouses((prev) => {
      const updatedList = prev.map((h) => (h.id === updated.id ? updated : h));
      storageService.saveHouses(updatedList, user?.email);
      return updatedList;
    });
    toast.show('Property updated');

    // 2. Sync to backend asynchronously in background
    supabaseService.saveHouse(updated).catch((err) => console.error('Failed to sync house:', err));
  };

  const handleDeleteHouse = (houseId: string) => {
    // 1. Update UI state & local storage instantly
    setHouses((prev) => {
      const updatedList = prev.filter((h) => h.id !== houseId);
      storageService.saveHouses(updatedList, user?.email);
      return updatedList;
    });
    storageService.deleteHouse(houseId, user?.email);
    toast.show('Property deleted');

    // 2. Sync to backend asynchronously in background
    supabaseService.deleteHouse(houseId).catch((err) => console.error('Failed to delete house:', err));
  };

  // Handlers for Payment operations (Optimistic Instant 0ms UI Updates)
  const handleSavePayment = (paymentData: Omit<Payment, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
    const now = new Date().toISOString();
    const newPayment: Payment = {
      ...paymentData,
      id: paymentData.id || ('pay_' + Date.now() + '_' + Math.random().toString(36).substring(2, 8)),
      createdAt: now,
      updatedAt: now,
    } as Payment;

    // 1. Update UI state instantly
    setPayments((prev) => {
      const exists = prev.some((p) => p.id === newPayment.id);
      let updated: Payment[];
      if (exists) {
        updated = prev.map((p) => (p.id === newPayment.id ? newPayment : p));
      } else {
        updated = [newPayment, ...prev];
      }
      storageService.savePayments(updated, user?.email);
      return updated;
    });
    toast.show('Payment recorded');

    // 2. Sync to backend asynchronously in background
    supabaseService.savePayment(paymentData).catch((err) => console.error('Failed to sync payment:', err));
  };

  const handleDeletePayment = (paymentId: string) => {
    // 1. Update UI state instantly
    setPayments((prev) => {
      const updated = prev.filter((p) => p.id !== paymentId);
      storageService.savePayments(updated, user?.email);
      return updated;
    });
    storageService.deletePayment(paymentId, user?.email);
    toast.show('Payment deleted');

    // 2. Sync to backend asynchronously in background
    supabaseService.deletePayment(paymentId).catch((err) => console.error('Failed to delete payment:', err));
  };

  const handleOpenRecordPayment = (houseId?: string) => {
    setEditingPayment(null);
    setPreselectedHouseId(houseId);
    setIsRecordPaymentOpen(true);
  };

  const handleEditPaymentFromHistory = (payment: Payment) => {
    setEditingPayment(payment);
    setIsRecordPaymentOpen(true);
  };

  const handleExportCSV = () => {
    const csvStr = storageService.exportCSV();
    const blob = new Blob([csvStr], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RentLedger_Ledger_${new Date().toISOString().substring(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.show('CSV exported');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0a0a0a] text-slate-900 dark:text-zinc-100 transition-colors duration-200">
      
      {/* Global Navbar */}
      <Navbar
        activeTab={activeTab}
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

      {/* Landing Page Entry View (Unauthenticated or explicit landing selection) */}
      {(activeTab === 'landing' || !user) ? (
        <LandingView
          onOpenAuth={() => setIsAuthOpen(true)}
          currency={currency}
        />
      ) : (
        /* Main Application Container for Authenticated Users */
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-8">
          {activeTab === 'dashboard' && (
            <DashboardView
              houses={houses}
              payments={payments}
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
              currentUser={user ? { id: user.id, email: user.email } : null}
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
              payments={payments}
              currency={currency}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              userEmail={user?.email}
              onOpenAuth={() => setIsAuthOpen(true)}
              onSignOut={handleSignOut}
              onRefreshData={loadData}
            />
          )}
        </main>
      )}

      {/* Record Payment Modal */}
      <RecordPaymentModal
        isOpen={isRecordPaymentOpen}
        onClose={() => setIsRecordPaymentOpen(false)}
        houses={houses}
        payments={payments}
        currency={currency}
        initialHouseId={preselectedHouseId}
        initialPayment={editingPayment}
        onSavePayment={handleSavePayment}
      />

      {/* Supabase Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={() => {
          try {
            const saved = localStorage.getItem('rentledger_demo_user');
            if (saved) {
              setUser(JSON.parse(saved));
            }
          } catch {}
          if (isSupabaseConfigured()) {
            supabase.auth.getUser().then(({ data }) => {
              if (data?.user) setUser(data.user);
            });
          }
          loadData();
          setActiveTab('dashboard');
        }}
      />

      {/* Mandatory Profile Onboarding Modal for New Google/Social Users */}
      {showOnboarding && user && (
        <OnboardingModal
          user={user}
          onComplete={handleOnboardingComplete}
        />
      )}

      {/* Accept Property Invite Modal */}
      <AcceptInviteModal
        isOpen={Boolean(inviteToken)}
        token={inviteToken}
        currentUser={user ? { id: user.id, email: user.email } : null}
        onOpenAuth={() => setIsAuthOpen(true)}
        onAcceptSuccess={(msg) => {
          loadData();
          setActiveTab('dashboard');
        }}
        onClose={() => setInviteToken(null)}
      />

      {/* Imperative Toaster Component */}
      <Toaster />

    </div>
  );
}
