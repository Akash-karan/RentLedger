import React, { useState } from 'react';
import { User } from '@supabase/supabase-js';
import { Building2, User as UserIcon, Phone, MapPin, CheckCircle2 } from 'lucide-react';
import { ModalPortal } from '../Common/ModalPortal';

interface OnboardingModalProps {
  user: User;
  onComplete: (profile: { name: string; phone: string; email: string; location: string }) => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ user, onComplete }) => {
  const defaultName = user.user_metadata?.full_name || user.user_metadata?.name || '';
  const defaultEmail = user.email || '';

  const [name, setName] = useState(defaultName);
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!phone.trim()) {
      setError('Please enter your contact phone number.');
      return;
    }
    if (!location.trim()) {
      setError('Please enter your city/location.');
      return;
    }

    onComplete({
      name: name.trim(),
      phone: phone.trim(),
      email: defaultEmail,
      location: location.trim(),
    });
  };

  return (
    <ModalPortal>
      <div className="modal-overlay animate-fadeIn">
        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-3xl max-w-md w-full p-7 shadow-2xl space-y-6 animate-scaleUp">
          
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 mx-auto flex items-center justify-center shadow-md">
              <Building2 className="w-6 h-6" />
            </div>
            <h2 className="font-outfit text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight pt-1">
              Account Profile
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium max-w-xs mx-auto">
              Please provide your contact details for automated receipt headers and property management.
            </p>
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
              <div className="relative">
                <input
                  type="text"
                  required
                  autoComplete="name"
                  placeholder="e.g. John Doe"
                  value={name}
                  onChange={(e) => { setName(e.target.value); setError(null); }}
                  className={`w-full form-control-plain text-xs font-medium ${name ? 'pl-3' : 'pl-9'}`}
                />
                {!name && (
                  <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                )}
              </div>
            </div>

            {/* Phone Number */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                Phone Number *
              </label>
              <div className="relative">
                <input
                  type="tel"
                  required
                  autoComplete="tel"
                  placeholder="+1 (555) 000-0000"
                  value={phone}
                  onChange={(e) => { setPhone(e.target.value); setError(null); }}
                  className={`w-full form-control-plain text-xs font-medium ${phone ? 'pl-3' : 'pl-9'}`}
                />
                {!phone && (
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                )}
              </div>
            </div>

            {/* Location */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                City / Location *
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  autoComplete="address-level2"
                  placeholder="San Francisco, CA"
                  value={location}
                  onChange={(e) => { setLocation(e.target.value); setError(null); }}
                  className={`w-full form-control-plain text-xs font-medium ${location ? 'pl-3' : 'pl-9'}`}
                />
                {!location && (
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                )}
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              className="btn-primary w-full py-3 text-xs font-bold shadow-md cursor-pointer flex items-center justify-center mt-2"
            >
              <span>Complete Setup</span>
            </button>
          </form>

        </div>
      </div>
    </ModalPortal>
  );
};
