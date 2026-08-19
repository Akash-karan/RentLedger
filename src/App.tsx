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

export function App() {
  const [activeTab, setActiveTab] = useState<string>('landing');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(true);
  const [currency, setCurrencyState] = useState<CurrencySymbol>('₹');

  const [houses, setHouses] = useState<House[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);

  // Auth State
  const [user, setUser] = useState<any>(null);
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

  // Check onboarding & route user into dashboard on login
  useEffect(() => {
    if (user) {
      if (!isProfileComplete(user)) {
        setShowOnboarding(true);
      } else {
        setShowOnboarding(false);
      }
      // Post-login flow: Route to dashboard if currently on landing page
      setActiveTab((prev) => (prev === 'landing' ? 'dashboard' : prev));
    } else {
      setShowOnboarding(false);
      // Unauthenticated state: Route to landing page
      setActiveTab('landing');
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

    if (isSupabaseConfigured()) {
      supabase.auth.getUser().then(({ data }) => {
        setUser(data.user);
      });

      const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
        const currentUser = session?.user ?? null;
        setUser(currentUser);

        if (event === 'SIGNED_OUT') {
          setActiveTab('landing');
        } else if (event === 'SIGNED_IN' && currentUser) {
          setActiveTab('dashboard');
        }
        loadData();
      });

      return () => {
        authListener.subscription.unsubscribe();
      };
    }
  }, []);

  const handleSignOut = async () => {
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

  // Load initial data (instant local load + async Supabase sync + RBAC merge)
  const loadData = async () => {
    let baseHouses = storageService.getHouses();
    let basePayments = storageService.getPayments();
    setCurrencyState(storageService.getCurrency());

    if (user) {
      await shareService.syncPendingInvitesForUser(user.id, user.email);
    }

    if (supabaseService.isConfigured()) {
      baseHouses = await supabaseService.fetchHouses(user?.email);
      basePayments = await supabaseService.fetchPayments();
    }

    if (user) {
      const shares = await shareService.getSharesForUser(user.id, user.email);
      const shareMap = new Map(shares.map(s => [s.houseId, s]));

      baseHouses = baseHouses.map(h => {
        const share = shareMap.get(h.id);
        if (share && share.sharedWithEmail?.toLowerCase() === user.email?.toLowerCase()) {
          return { ...h, userRole: share.role, isOwner: false };
        }
        return { ...h, isOwner: true };
      });
    }

    setHouses(baseHouses);
    setPayments(basePayments);
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const setCurrency = (c: CurrencySymbol) => {
    setCurrencyState(c);
    storageService.setCurrency(c);
  };

  // Summary Metrics
  const summaryMetrics = useMemo(() => {
    return analyticsService.getSummaryMetrics(houses, payments);
  }, [houses, payments]);

  // Handlers for House operations
  const handleAddHouse = async (houseData: Omit<House, 'id' | 'createdAt' | 'updatedAt'>) => {
    await supabaseService.saveHouse(houseData);
    await loadData();
  };

  const handleEditHouse = async (houseData: House) => {
    await supabaseService.saveHouse(houseData);
    await loadData();
  };

  const handleDeleteHouse = async (houseId: string) => {
    await supabaseService.deleteHouse(houseId);
    await loadData();
  };

  // Handlers for Payment operations
  const handleSavePayment = async (paymentData: Omit<Payment, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
    await supabaseService.savePayment(paymentData);
    await loadData();
  };

  const handleDeletePayment = async (paymentId: string) => {
    await supabaseService.deletePayment(paymentId);
    await loadData();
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
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0a0a0a] text-slate-900 dark:text-zinc-100 transition-colors duration-200">
      
      {/* Top Sticky Header */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isDarkMode={isDarkMode}
        setIsDarkMode={setIsDarkMode}
        currency={currency}
        setCurrency={setCurrency}
        userEmail={user?.email}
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

    </div>
  );
}
