import React, { useRef, useState } from 'react';
import { 
  Download, 
  Upload, 
  RotateCcw, 
  Trash2, 
  FileSpreadsheet,
  Edit2,
  Check
} from 'lucide-react';
import { CurrencySymbol } from '../../types';
import { storageService } from '../../services/storageService';
import { Toast, ToastState } from '../Common/Toast';

interface OwnerProfile {
  name: string;
  phone: string;
  email: string;
  location: string;
}

const PROFILE_STORAGE_KEY = 'rentledger_owner_profile_v1';

interface SettingsViewProps {
  currency: CurrencySymbol;
  setCurrency: (c: CurrencySymbol) => void;
  onRefreshData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  currency,
  setCurrency,
  onRefreshData,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Top-Right Toast State
  const [toast, setToast] = useState<ToastState | null>(null);

  // Editing state toggle (locked by default)
  const [isEditing, setIsEditing] = useState(false);

  // Saved Profile state
  const [profile, setProfile] = useState<OwnerProfile>(() => {
    try {
      const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
      return saved ? JSON.parse(saved) : { name: '', phone: '', email: '', location: '' };
    } catch {
      return { name: '', phone: '', email: '', location: '' };
    }
  });

  const handleProfileButtonClick = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEditing) {
      // Save profile
      try {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
        setIsEditing(false);
        setToast({ type: 'success', message: 'Profile updated successfully.' });
      } catch {
        setToast({ type: 'error', message: 'Failed to update profile.' });
      }
    } else {
      // Enable editing
      setIsEditing(true);
      setTimeout(() => {
        nameInputRef.current?.focus();
      }, 50);
    }
  };

  const handleExportJSON = () => {
    const jsonStr = storageService.exportJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RentLedger_Backup_${new Date().toISOString().substring(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);

    setToast({ type: 'success', message: 'JSON backup exported successfully.' });
  };

  const handleExportCSV = () => {
    const csvStr = storageService.exportCSV();
    const blob = new Blob([csvStr], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RentLedger_Transactions_${new Date().toISOString().substring(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    setToast({ type: 'success', message: 'Ledger CSV exported successfully.' });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const res = storageService.importJSON(content);
      if (res.success) {
        setToast({ type: 'success', message: res.message });
        onRefreshData();
      } else {
        setToast({ type: 'error', message: res.message });
      }
    };
    reader.readAsText(file);
    if (e.target) e.target.value = '';
  };

  const handleResetDemo = () => {
    if (window.confirm('Reset all properties and payments back to sample dataset?')) {
      storageService.resetToDemo();
      onRefreshData();
      setToast({ type: 'success', message: 'Application reset to sample demo data.' });
    }
  };

  const handleClearAll = () => {
    if (window.confirm('Are you sure you want to clear ALL properties and payment records? This action cannot be undone.')) {
      storageService.clearAllData();
      onRefreshData();
      setToast({ type: 'success', message: 'All local data cleared.' });
    }
  };

  const housesCount = storageService.getHouses().length;
  const paymentsCount = storageService.getPayments().length;

  return (
    <>
      {/* Top-Right Absolute Floating Toast Notification - Completely outside layout flow */}
      <Toast toast={toast} onClose={() => setToast(null)} />

      <div className="space-y-6 pb-12 max-w-4xl mx-auto">
        
        {/* Page Header */}
        <div>
          <h1 className="font-outfit text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Settings
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 font-medium mt-0.5">
            Manage owner details, regional preferences, and local data.
          </p>
        </div>

        {/* 1. Owner Profile Section */}
        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-outfit text-base font-bold text-slate-900 dark:text-white">
                Owner Profile
              </h2>
              <p className="text-xs text-slate-400 dark:text-zinc-500 font-medium mt-0.5">
                Personal owner details
              </p>
            </div>
            <button
              onClick={handleProfileButtonClick}
              className={`flex items-center space-x-2 px-4 py-2 rounded-xl font-bold text-xs shadow-sm transition-all duration-150 cursor-pointer ${
                isEditing
                  ? 'bg-slate-900 hover:bg-slate-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 scale-105'
                  : 'bg-slate-100 dark:bg-zinc-900 hover:bg-slate-200 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-800'
              }`}
            >
              {isEditing ? <Check className="w-3.5 h-3.5" /> : <Edit2 className="w-3.5 h-3.5" />}
              <span>{isEditing ? 'Save' : 'Edit'}</span>
            </button>
          </div>

          <form onSubmit={handleProfileButtonClick} className="space-y-4 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                  Full Name
                </label>
                <input
                  ref={nameInputRef}
                  type="text"
                  disabled={!isEditing}
                  placeholder="e.g. Mazra Owner"
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-all ${
                    isEditing
                      ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-white border-slate-300 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-zinc-400 shadow-sm'
                      : 'bg-slate-100/80 dark:bg-zinc-900/40 text-slate-500 dark:text-zinc-500 border-slate-200/60 dark:border-zinc-800/60 cursor-not-allowed select-none opacity-80'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                  Contact Phone
                </label>
                <input
                  type="text"
                  disabled={!isEditing}
                  placeholder="e.g. +91 98765 43210"
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-all ${
                    isEditing
                      ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-white border-slate-300 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-zinc-400 shadow-sm'
                      : 'bg-slate-100/80 dark:bg-zinc-900/40 text-slate-500 dark:text-zinc-500 border-slate-200/60 dark:border-zinc-800/60 cursor-not-allowed select-none opacity-80'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  disabled={!isEditing}
                  placeholder="e.g. owner@example.com"
                  value={profile.email}
                  onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-all ${
                    isEditing
                      ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-white border-slate-300 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-zinc-400 shadow-sm'
                      : 'bg-slate-100/80 dark:bg-zinc-900/40 text-slate-500 dark:text-zinc-500 border-slate-200/60 dark:border-zinc-800/60 cursor-not-allowed select-none opacity-80'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                  Location / Address
                </label>
                <input
                  type="text"
                  disabled={!isEditing}
                  placeholder="e.g. Chennai, Tamil Nadu"
                  value={profile.location}
                  onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-all ${
                    isEditing
                      ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-white border-slate-300 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-zinc-400 shadow-sm'
                      : 'bg-slate-100/80 dark:bg-zinc-900/40 text-slate-500 dark:text-zinc-500 border-slate-200/60 dark:border-zinc-800/60 cursor-not-allowed select-none opacity-80'
                  }`}
                />
              </div>
            </div>
          </form>
        </div>

        {/* 2. Preferences Section (Currency) */}
        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-4">
          <div>
            <h2 className="font-outfit text-base font-bold text-slate-900 dark:text-white">
              Application Preferences
            </h2>
            <p className="text-xs text-slate-400 dark:text-zinc-500 font-medium mt-0.5">
              Regional currency settings
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
            <div>
              <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 block">
                Currency Symbol
              </span>
              <span className="text-[11px] text-slate-400 dark:text-zinc-500 font-medium">
                Monetary symbol used across the app
              </span>
            </div>
            <select
              value={currency}
              onChange={(e) => {
                setCurrency(e.target.value as CurrencySymbol);
                setToast({ type: 'success', message: 'Currency updated successfully.' });
              }}
              className="form-select font-outfit font-extrabold min-w-[14rem] text-xs"
            >
              <option value="₹">₹ - Indian Rupee (INR)</option>
              <option value="$">$ - US Dollar (USD)</option>
              <option value="€">€ - Euro (EUR)</option>
              <option value="£">£ - British Pound (GBP)</option>
            </select>
          </div>
        </div>

        {/* 3. Data Backup & Export Section */}
        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-4">
          <div>
            <h2 className="font-outfit text-base font-bold text-slate-900 dark:text-white">
              Backup & Export
            </h2>
            <p className="text-xs text-slate-400 dark:text-zinc-500 font-medium mt-0.5">
              Backup and export options
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <button
              onClick={handleExportJSON}
              className="flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-900 hover:bg-slate-200 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export JSON Backup</span>
            </button>

            <button
              onClick={handleExportCSV}
              className="flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-900 hover:bg-slate-200 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Ledger CSV</span>
            </button>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-900 hover:bg-slate-200 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Restore JSON Backup</span>
            </button>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".json"
              className="hidden"
            />
          </div>
        </div>

        {/* 4. Local Storage & Reset Section */}
        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-4">
          <div>
            <h2 className="font-outfit text-base font-bold text-slate-900 dark:text-white">
              Storage & Data Management
            </h2>
            <p className="text-xs text-slate-400 dark:text-zinc-500 font-medium mt-0.5">
              Local storage overview and reset
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 bg-slate-50 dark:bg-zinc-900 p-4 rounded-xl text-xs border border-slate-200 dark:border-zinc-800">
            <div>
              <span className="text-slate-400 dark:text-zinc-400 font-medium">Properties Stored:</span>
              <span className="ml-2 font-outfit font-extrabold text-slate-900 dark:text-white text-sm">{housesCount}</span>
            </div>
            <div>
              <span className="text-slate-400 dark:text-zinc-400 font-medium">Records Stored:</span>
              <span className="ml-2 font-outfit font-extrabold text-slate-900 dark:text-white text-sm">{paymentsCount}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3 pt-1">
            <button
              onClick={handleResetDemo}
              className="flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-900 text-slate-700 dark:text-zinc-300 text-xs font-semibold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Demo Data</span>
            </button>

            <button
              onClick={handleClearAll}
              className="flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-400 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear All Data</span>
            </button>
          </div>
        </div>

      </div>
    </>
  );
};
