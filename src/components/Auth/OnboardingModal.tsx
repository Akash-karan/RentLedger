import React, { useState } from 'react';
import { ModalPortal } from '../Common/ModalPortal';
import { ModalOverlay } from '../Common/ModalOverlay';
import { AppUser, OwnerProfile, authService } from '../../services/authService';

interface OnboardingModalProps {
  user: AppUser;
  onComplete: (profile: OwnerProfile) => Promise<void>;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ user, onComplete }) => {
  const existing = authService.getProfile(user);
  const defaultEmail = user.email || '';

  const [name, setName] = useState(existing.name);
  const [phone, setPhone] = useState(existing.phone);
  const [location, setLocation] = useState(existing.location);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setError('Phone number must be exactly 10 digits.');
      return;
    }
    if (!location.trim()) {
      setError('Please enter your location.');
      return;
    }

    if (name.trim().length > 120 || location.trim().length > 120) {
      setError('Name and location must be 120 characters or fewer.');
      return;
    }

    setSaving(true);
    try {
      await onComplete({ name: name.trim(), phone: cleanPhone, location: location.trim() });
    } catch (err: any) {
      setError(err?.message || 'Could not save your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 10);
    setPhone(val);
    setError(null);
  };

  return (
    <ModalPortal>
      <ModalOverlay closeOnBackdrop={false} className="animate-fadeIn">
        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-3xl max-w-md w-full p-7 shadow-2xl space-y-6 animate-scaleUp">
          
          {/* Header */}
          <div className="text-center space-y-2">
            <h2 className="font-outfit text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight pt-1">
              Account Profile
            </h2>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold text-center">
              {error}
            </div>
          )}

          {/* Onboarding Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Email (Read Only) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                Email Address
              </label>
              <input
                type="email"
                disabled
                autoComplete="email"
                value={defaultEmail}
                className="w-full form-control-plain text-xs font-medium bg-slate-100 dark:bg-zinc-900/60 text-slate-500 dark:text-zinc-500 cursor-not-allowed opacity-80"
              />
            </div>

            {/* Full Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                autoComplete="name"
                placeholder="e.g. John Doe"
                value={name}
                onChange={(e) => { setName(e.target.value); setError(null); }}
                className="w-full form-control-plain text-xs font-medium"
              />
            </div>

            {/* Phone Number */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                Phone Number *
              </label>
              <input
                type="tel"
                required
                autoComplete="tel"
                maxLength={10}
                placeholder="10-digit mobile number"
                value={phone}
                onChange={handlePhoneChange}
                className="w-full form-control-plain text-xs font-medium"
              />
            </div>

            {/* Location */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                Location *
              </label>
              <input
                type="text"
                required
                autoComplete="address-level2"
                placeholder="e.g. Mumbai"
                value={location}
                onChange={(e) => { setLocation(e.target.value); setError(null); }}
                className="w-full form-control-plain text-xs font-medium"
              />
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={saving}
              className="btn-primary w-full py-3 text-xs font-bold shadow-md cursor-pointer flex items-center justify-center mt-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <span>{saving ? 'Saving...' : 'Complete Setup'}</span>
            </button>
          </form>

        </div>
      </ModalOverlay>
    </ModalPortal>
  );
};
