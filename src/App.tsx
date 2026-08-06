import React, { useState, useEffect, useMemo } from 'react';
import { Navbar } from './components/Layout/Navbar';
import { DashboardView } from './components/Dashboard/DashboardView';
import { HouseManagement } from './components/Houses/HouseManagement';
import { PropertyModal } from './components/Houses/PropertyModal';
import { RecordPaymentModal } from './components/Payments/RecordPaymentModal';
import { PaymentHistory } from './components/Payments/PaymentHistory';
import { AnalyticsView } from './components/Analytics/AnalyticsView';
import { SettingsView } from './components/Settings/SettingsView';
import { House, Payment, CurrencySymbol } from './types';
import { storageService } from './services/storageService';
import { analyticsService } from './services/analyticsService';
import { currencyService } from './services/currencyService';

export function App() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(true);
  const [currency, setCurrencyState] = useState<CurrencySymbol>('₹');

  const [houses, setHouses] = useState<House[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);

  // Modal states
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState<boolean>(false);
  const [isAddPropertyOpen, setIsAddPropertyOpen] = useState<boolean>(false);
  const [preselectedHouseId, setPreselectedHouseId] = useState<string | undefined>(undefined);
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);

  // Initialize live exchange rates
  useEffect(() => {
    currencyService.fetchLiveRates();
  }, []);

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

  // Load initial data
  const loadData = () => {
    const loadedHouses = storageService.getHouses();
    const loadedPayments = storageService.getPayments();
    const loadedCurrency = storageService.getCurrency();

    setHouses(loadedHouses);
    setPayments(loadedPayments);
    setCurrencyState(loadedCurrency);
  };

  useEffect(() => {
    loadData();
  }, []);

  const setCurrency = (c: CurrencySymbol) => {
    setCurrencyState(c);
    storageService.setCurrency(c);
  };

  // Summary Metrics
  const summaryMetrics = useMemo(() => {
    return analyticsService.getSummaryMetrics(houses, payments);
  }, [houses, payments]);

  // Handlers for House operations
  const handleAddHouse = (houseData: Omit<House, 'id' | 'createdAt' | 'updatedAt'>) => {
    storageService.addOrUpdateHouse(houseData);
    loadData();
  };

  const handleEditHouse = (houseData: House) => {
    storageService.addOrUpdateHouse(houseData);
    loadData();
  };

  const handleDeleteHouse = (houseId: string) => {
    storageService.deleteHouse(houseId);
    loadData();
  };

  // Handlers for Payment operations
  const handleSavePayment = (paymentData: Omit<Payment, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
    storageService.addOrUpdatePayment(paymentData);
    loadData();
  };

  const handleDeletePayment = (paymentId: string) => {
    storageService.deletePayment(paymentId);
    loadData();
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
      />

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'dashboard' && (
          <DashboardView
            houses={houses}
            payments={payments}
            summary={summaryMetrics}
            currency={currency}
            onOpenRecordPayment={handleOpenRecordPayment}
            onOpenAddHouse={() => setIsAddPropertyOpen(true)}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'houses' && (
          <HouseManagement
            houses={houses}
            currency={currency}
            onAddHouse={handleAddHouse}
            onEditHouse={handleEditHouse}
            onDeleteHouse={handleDeleteHouse}
            onRecordPayment={(hId) => handleOpenRecordPayment(hId)}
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
            currency={currency}
            setCurrency={setCurrency}
            onRefreshData={loadData}
          />
        )}
      </main>

      {/* Property Creation Modal (Accessible directly from Dashboard & Houses) */}
      <PropertyModal
        isOpen={isAddPropertyOpen}
        onClose={() => setIsAddPropertyOpen(false)}
        onSaveHouse={handleAddHouse}
      />

      {/* Record Payment Modal */}
      <RecordPaymentModal
        isOpen={isRecordPaymentOpen}
        onClose={() => setIsRecordPaymentOpen(false)}
        houses={houses}
        currency={currency}
        initialHouseId={preselectedHouseId}
        initialPayment={editingPayment}
        onSavePayment={handleSavePayment}
      />

    </div>
  );
}
