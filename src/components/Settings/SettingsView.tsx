import React, { useRef, useState, useEffect } from 'react';
import { 
  Download, 
  Upload, 
  FileSpreadsheet,
  Edit2,
  Check,
  LogOut,
  User,
  Phone,
  Mail,
  MapPin
} from 'lucide-react';
import { storageService } from '../../services/storageService';
import { Toast, ToastState } from '../Common/Toast';
import { getUserDisplayName } from '../../types';

interface OwnerProfile {
  name: string;
  phone: string;
  email: string;
  location: string;
}

const PROFILE_STORAGE_KEY = 'rentledger_owner_profile_v1';

interface SettingsViewProps {
  userEmail?: string | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
  onRefreshData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  userEmail,
  onOpenAuth,
  onSignOut,
  onRefreshData,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Top-Right Toast State
  const [toast, setToast] = useState<ToastState | null>(null);

  // Editing state toggle (locked by default)
  const [isEditing, setIsEditing] = useState(false);

  // Saved Profile state with login auto-fill
  const [profile, setProfile] = useState<OwnerProfile>(() => {
    try {
      const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : {};
      const fallbackName = getUserDisplayName(userEmail);
      return {
        name: parsed.name || fallbackName,
        phone: parsed.phone || '',
        email: userEmail || parsed.email || '',
        location: parsed.location || '',
      };
    } catch {
      return { name: getUserDisplayName(userEmail), phone: '', email: userEmail || '', location: '' };
    }
  });

  // Sync profile.email & profile.name if user logs in
  useEffect(() => {
    if (userEmail) {
      setProfile(prev => ({
        ...prev,
        email: userEmail,
        name: prev.name || getUserDisplayName(userEmail),
      }));
    }
  }, [userEmail]);

  const handleProfileButtonClick = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEditing) {
      // Save profile
      try {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
        setIsEditing(false);
        setToast({ type: 'success', message: 'Profile updated' });
      } catch {
        setToast({ type: 'error', message: 'Update failed' });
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

    setToast({ type: 'success', message: 'Backup exported' });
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

    setToast({ type: 'success', message: 'CSV exported' });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const res = storageService.importJSON(content);
      if (res.success) {
        setToast({ type: 'success', message: 'Backup restored' });
        onRefreshData();
      } else {
        setToast({ type: 'error', message: 'Import failed' });
      }
    };
    reader.readAsText(file);
    if (e.target) e.target.value = '';
  };

  return (
    <>
      <Toast toast={toast} onClose={() => setToast(null)} />

      <div className="space-y-6 pb-12 max-w-4xl mx-auto">
        
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-outfit text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Account Settings
            </h1>
            <p className="text-sm text-slate-500 dark:text-zinc-400 font-medium mt-0.5">
              Configure owner credentials, export transaction ledgers, and manage backups.
            </p>
          </div>

          {userEmail ? (
            <button
              onClick={onSignOut}
              className="px-4 py-2 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 transition-colors flex items-center space-x-2 cursor-pointer self-start sm:self-auto"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              onClick={onOpenAuth}
              className="btn-primary text-xs py-2 px-4 font-bold cursor-pointer self-start sm:self-auto"
            >
              Sign In Account
            </button>
          )}
        </div>

        {/* Owner Profile Card */}
        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800/80 pb-4">
            <div>
              <h2 className="font-outfit text-base font-bold text-slate-900 dark:text-white">
                Owner Profile
              </h2>
              <p className="text-xs text-slate-400 dark:text-zinc-500 font-medium mt-0.5">
                Contact details printed on PDF receipts.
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

          <form onSubmit={handleProfileButtonClick} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 w-full">
              
              {/* Full Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
                  Full Name *
                </label>
                <div className="relative">
                  <input
                    ref={nameInputRef}
                    type="text"
                    autoComplete="name"
                    disabled={!isEditing}
                    placeholder="Ramesh Kumar"
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-all ${
                      isEditing
                        ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-white border-slate-300 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-zinc-400 shadow-sm'
                        : 'bg-slate-100/80 dark:bg-zinc-900/40 text-slate-700 dark:text-zinc-300 border-slate-200/60 dark:border-zinc-800/60 cursor-not-allowed select-none'
                    }`}
                  />
                </div>
              </div>

              {/* Email Address */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
                  Email Address *
                </label>
                <div className="relative">
                  <input
                    type="email"
                    autoComplete="email"
                    disabled={!isEditing}
                    placeholder="owner@example.com"
                    value={profile.email}
                    onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-all ${
                      isEditing
                        ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-white border-slate-300 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-zinc-400 shadow-sm'
                        : 'bg-slate-100/80 dark:bg-zinc-900/40 text-slate-700 dark:text-zinc-300 border-slate-200/60 dark:border-zinc-800/60 cursor-not-allowed select-none'
                    }`}
                  />
                </div>
              </div>

              {/* Contact Phone */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
                  Contact Phone
                </label>
                <div className="relative">
                  <input
                    type="tel"
                    autoComplete="tel"
                    disabled={!isEditing}
                    placeholder="+91 98765 43210"
                    value={profile.phone}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-all ${
                      isEditing
                        ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-white border-slate-300 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-zinc-400 shadow-sm'
                        : 'bg-slate-100/80 dark:bg-zinc-900/40 text-slate-700 dark:text-zinc-300 border-slate-200/60 dark:border-zinc-800/60 cursor-not-allowed select-none'
                    }`}
                  />
                </div>
              </div>

              {/* Location / Address */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
                  Location / Address
                </label>
                <div className="relative">
                  <input
                    type="text"
                    autoComplete="street-address"
                    disabled={!isEditing}
                    placeholder="Chennai, Tamil Nadu"
                    value={profile.location}
                    onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-all ${
                      isEditing
                        ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-white border-slate-300 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-zinc-400 shadow-sm'
                        : 'bg-slate-100/80 dark:bg-zinc-900/40 text-slate-700 dark:text-zinc-300 border-slate-200/60 dark:border-zinc-800/60 cursor-not-allowed select-none'
                    }`}
                  />
                </div>
              </div>

            </div>
          </form>
        </div>

        {/* Data Backup & Export Section */}
        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-4">
          <div>
            <h2 className="font-outfit text-base font-bold text-slate-900 dark:text-white">
              Data Backup & Export
            </h2>
            <p className="text-xs text-slate-400 dark:text-zinc-500 font-medium mt-0.5">
              Download CSV ledgers or restore JSON backups.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <button
              onClick={handleExportJSON}
              className="btn-secondary text-xs"
            >
              <Download className="w-4 h-4" />
              <span>Export JSON Backup</span>
            </button>

            <button
              onClick={handleExportCSV}
              className="btn-secondary text-xs"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Ledger CSV</span>
            </button>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="btn-secondary text-xs"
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

      </div>
    </>
  );
};
