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
import { AppUser, OwnerProfile, authService } from '../../services/authService';
import { toast } from '../Common/Toast';
import { CurrencySymbol, House, Payment, getUserDisplayName } from '../../types';
import { Button } from '../Common/Button';
import { ModalPortal } from '../Common/ModalPortal';
import { ModalOverlay } from '../Common/ModalOverlay';

const MAX_BACKUP_BYTES = 50 * 1024 * 1024;

interface SettingsViewProps {
  user: AppUser | null;
  houses: House[];
  payments: Payment[];
  currency: CurrencySymbol;
  onOpenAuth: () => void;
  onSignOut: () => void;
  onSaveProfile: (profile: OwnerProfile) => Promise<void>;
  onImportData: (json: string) => Promise<void>;
}

const downloadFile = (content: string, type: string, fileName: string) => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const SettingsView: React.FC<SettingsViewProps> = ({
  user,
  houses,
  payments,
  currency,
  onOpenAuth,
  onSignOut,
  onSaveProfile,
  onImportData,
}) => {
  const [isSignOutConfirmOpen, setIsSignOutConfirmOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const userEmail = user?.email || '';

  const [isEditing, setIsEditing] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [importing, setImporting] = useState(false);

  const profileFromUser = (): OwnerProfile & { email: string } => {
    const p = authService.getProfile(user);
    return { ...p, name: p.name || getUserDisplayName(userEmail), email: userEmail };
  };
  const [profile, setProfile] = useState(profileFromUser);

  useEffect(() => {
    if (!isEditing) setProfile(profileFromUser());
  }, [user]);

  const handleProfileButtonClick = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEditing) {
      setIsEditing(true);
      setTimeout(() => nameInputRef.current?.focus(), 50);
      return;
    }

    if (!profile.name.trim()) {
      toast.show('Full name is required.', 'error');
      return;
    }
    if (profile.phone && profile.phone.length !== 10) {
      toast.show('Phone number must be exactly 10 digits.', 'error');
      return;
    }
    if (profile.name.trim().length > 120 || profile.location.trim().length > 120) {
      toast.show('Name and location must be 120 characters or fewer.', 'error');
      return;
    }

    setSavingProfile(true);
    try {
      await onSaveProfile({ name: profile.name, phone: profile.phone, location: profile.location });
      setIsEditing(false);
      toast.show('Profile updated');
    } catch (err: any) {
      toast.show(err?.message || 'Update failed', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleExportJSON = () => {
    downloadFile(
      storageService.exportJSON(houses, payments, currency),
      'application/json',
      `Rento_Backup_${new Date().toISOString().substring(0, 10)}.json`,
    );
    toast.show('Backup exported');
  };

  const handleExportCSV = () => {
    downloadFile(
      storageService.exportCSV(houses, payments),
      'text/csv',
      `Rento_Transactions_${new Date().toISOString().substring(0, 10)}.csv`,
    );
    toast.show('CSV exported');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_BACKUP_BYTES) {
      toast.show('Backup file is too large (max 50 MB).', 'error');
      return;
    }
    if (!window.confirm('Import this backup? Its properties and payments will be added to your account as new records.')) {
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => toast.show('Could not read the file.', 'error');
    reader.onload = async (event) => {
      setImporting(true);
      try {
        await onImportData(String(event.target?.result || ''));
      } catch (err: any) {
        toast.show(err?.message || 'Import failed', 'error');
      } finally {
        setImporting(false);
      }
    };
    reader.readAsText(file);
  };

  return (
    <>
      <div className="space-y-6 pb-12 max-w-4xl mx-auto">
        
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-outfit text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Account Settings
            </h1>
            <p className="text-sm text-slate-500 dark:text-zinc-400 font-medium mt-0.5">
              Manage your account preferences, profile details, and data backups.
            </p>
          </div>

          {userEmail ? (
            <button
              onClick={() => setIsSignOutConfirmOpen(true)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 shadow-md border border-rose-600/80 transition-colors flex items-center space-x-2 cursor-pointer self-start sm:self-auto"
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

        {/* Profile Card */}
        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800/80 pb-4">
            <div>
              <h2 className="font-outfit text-base font-bold text-slate-900 dark:text-white">
                Profile
              </h2>
              <p className="text-xs text-slate-400 dark:text-zinc-500 font-medium mt-0.5">
                Manage your personal details and contact information.
              </p>
            </div>
            <Button
              type="button"
              variant={isEditing ? 'primary' : 'secondary'}
              icon={isEditing ? Check : Edit2}
              onClick={handleProfileButtonClick}
              disabled={savingProfile}
              size="sm"
            >
              {isEditing ? (savingProfile ? 'Saving...' : 'Save') : 'Edit'}
            </Button>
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
                    disabled={true}
                    placeholder="owner@example.com"
                    value={profile.email}
                    className="w-full px-3.5 py-2.5 rounded-xl border text-xs font-medium bg-slate-100/80 dark:bg-zinc-900/40 text-slate-500 dark:text-zinc-500 border-slate-200/60 dark:border-zinc-800/60 cursor-not-allowed select-none opacity-80"
                  />
                </div>
              </div>

              {/* Contact Phone */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
                  Phone Number
                </label>
                <div className="relative">
                  <input
                    type="tel"
                    autoComplete="tel"
                    maxLength={10}
                    disabled={!isEditing}
                    placeholder="10-digit mobile number"
                    value={profile.phone}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-all ${
                      isEditing
                        ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-white border-slate-300 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-zinc-400 shadow-sm'
                        : 'bg-slate-100/80 dark:bg-zinc-900/40 text-slate-700 dark:text-zinc-300 border-slate-200/60 dark:border-zinc-800/60 cursor-not-allowed select-none'
                    }`}
                  />
                </div>
              </div>

              {/* Location */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
                  Location
                </label>
                <div className="relative">
                  <input
                    type="text"
                    autoComplete="address-level2"
                    disabled={!isEditing}
                    placeholder="e.g. Mumbai"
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
              Export ledger records or back up and restore system data.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <Button
              variant="secondary"
              icon={Download}
              onClick={handleExportJSON}
            >
              Export JSON Backup
            </Button>

            <Button
              variant="secondary"
              icon={FileSpreadsheet}
              onClick={handleExportCSV}
            >
              Export Ledger CSV
            </Button>

            <Button
              variant="secondary"
              icon={Upload}
              disabled={importing}
              onClick={() => fileInputRef.current?.click()}
            >
              {importing ? 'Importing...' : 'Import JSON Backup'}
            </Button>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".json,application/json"
              className="hidden"
            />
          </div>
          <p className="text-[11px] text-slate-400 dark:text-zinc-500 font-medium">
            Backups include properties, rooms, tenants and payments. Tenant ID documents are not included in exports.
          </p>
        </div>

      </div>

      {isSignOutConfirmOpen && (
        <ModalPortal>
          <ModalOverlay onClose={() => setIsSignOutConfirmOpen(false)}>
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4">
              <div className="flex items-center space-x-3 text-rose-600">
                <LogOut className="w-5 h-5" />
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Sign Out?</h3>
              </div>
              <p className="text-sm text-slate-500 dark:text-zinc-400 leading-relaxed">
                Do you really want to leave?
              </p>
              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsSignOutConfirmOpen(false)}
                  className="form-btn text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-900 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsSignOutConfirmOpen(false);
                    onSignOut();
                  }}
                  className="form-btn text-white bg-rose-600 hover:bg-rose-500 text-sm font-semibold shadow-md"
                >
                  Sign Out
                </button>
              </div>
            </div>
          </ModalOverlay>
        </ModalPortal>
      )}
    </>
  );
};
