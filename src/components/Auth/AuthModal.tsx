import React, { useState } from 'react';
import { Mail, Lock, User, LogIn, UserPlus, X, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../services/supabaseClient';
import { ModalPortal } from '../Common/ModalPortal';
import { getUserDisplayName } from '../../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const isConfigured = isSupabaseConfigured();

  const handleGoogleAuth = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    const userEmail = email.trim() || 'google.user@example.com';
    const derivedName = getUserDisplayName(fullName.trim() || userEmail);

    if (!isConfigured) {
      const mockUser = {
        id: 'google-user-demo-' + Date.now(),
        email: userEmail,
        user_metadata: { full_name: derivedName }
      };
      localStorage.setItem('rentledger_demo_user', JSON.stringify(mockUser));
      localStorage.setItem('rentledger_owner_profile_v1', JSON.stringify({
        name: derivedName,
        phone: '',
        email: userEmail,
        location: ''
      }));
      onSuccess();
      onClose();
      return;
    }

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (error) throw error;
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to initiate Google sign in.');
    }
  };

  const getRegisteredAccounts = (): Record<string, { password?: string; fullName?: string }> => {
    try {
      const data = localStorage.getItem('rentledger_registered_accounts_v1');
      return data ? JSON.parse(data) : {};
    } catch {
      return {};
    }
  };

  const registerAccount = (userEmail: string, userPassword?: string, userFullName?: string) => {
    try {
      const accounts = getRegisteredAccounts();
      const key = userEmail.trim().toLowerCase();
      const effectiveName = userFullName || getUserDisplayName(userEmail);
      accounts[key] = {
        password: userPassword || '',
        fullName: effectiveName,
      };
      localStorage.setItem('rentledger_registered_accounts_v1', JSON.stringify(accounts));
    } catch (e) {
      console.error(e);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);

    const normalizedEmail = email.trim().toLowerCase();
    const registeredAccounts = getRegisteredAccounts();
    const existingAccount = registeredAccounts[normalizedEmail];
    const effectiveName = fullName.trim() || existingAccount?.fullName || getUserDisplayName(normalizedEmail);

    const completeLocalAuth = (userData: any) => {
      registerAccount(normalizedEmail, password, effectiveName);
      localStorage.setItem('rentledger_demo_user', JSON.stringify(userData));
      localStorage.setItem('rentledger_owner_profile_v1', JSON.stringify({
        name: effectiveName,
        phone: '',
        email: userData.email,
        location: ''
      }));
      setLoading(false);
      onSuccess();
      onClose();
    };

    // Duplicate email check on Sign Up
    if (mode === 'signup') {
      if (registeredAccounts[normalizedEmail]) {
        setErrorMsg('An account with this email address already exists. Please sign in instead.');
        setLoading(false);
        return;
      }
    }

    if (!isConfigured) {
      if (mode === 'signin') {
        const existing = registeredAccounts[normalizedEmail];
        if (existing && existing.password && existing.password !== password) {
          setErrorMsg('Invalid password. Please check your credentials.');
          setLoading(false);
          return;
        }
      }
      const mockUser = {
        id: 'local-user-' + Date.now(),
        email: normalizedEmail || 'user@example.com',
        user_metadata: { full_name: effectiveName }
      };
      completeLocalAuth(mockUser);
      return;
    }

    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (error) throw error;
        setLoading(false);
        onSuccess();
        onClose();
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            data: {
              full_name: fullName,
            },
          },
        });

        if (error) throw error;

        registerAccount(normalizedEmail, password, fullName);

        // Auto sign-in user immediately so they land directly in dashboard
        const { data: signInData, error: signInErr } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

        if (!signInErr && signInData?.session) {
          setLoading(false);
          onSuccess();
          onClose();
        } else {
          const fallbackUser = data?.user || {
            id: 'user-' + Date.now(),
            email: normalizedEmail,
            user_metadata: { full_name: fullName }
          };
          completeLocalAuth(fallbackUser);
        }
      }
    } catch (err: any) {
      const errMsg = (err.message || '').toLowerCase();
      const isAlreadyExists = errMsg.includes('already registered') || 
                              errMsg.includes('already exists') || 
                              errMsg.includes('user_already_exists') || 
                              errMsg.includes('identity_already_exists');

      if (isAlreadyExists) {
        registerAccount(normalizedEmail, password, fullName);
        setErrorMsg('An account with this email address already exists. Please sign in instead.');
        setLoading(false);
        return;
      }

      const isRateLimit = errMsg.includes('rate limit') || errMsg.includes('limit');
      const isNetworkError = err.message?.includes('FetchError') || err.message?.includes('Failed to fetch') || !isConfigured;

      if (isRateLimit || isNetworkError) {
        completeLocalAuth({
          id: 'user-' + Date.now(),
          email: normalizedEmail || 'landlord@example.com',
          user_metadata: { full_name: fullName || 'Landlord' }
        });
      } else {
        setErrorMsg(err.message || 'An error occurred during authentication.');
        setLoading(false);
      }
    }
  };

  return (
    <ModalPortal>
      <div className="modal-overlay">
        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-fadeIn relative">
          
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800/80 pb-4">
            <div>
              <h2 className="font-outfit text-xl font-extrabold text-slate-900 dark:text-white">
                {mode === 'signin' ? 'Sign In' : 'Create Account'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-0.5">
                {mode === 'signin'
                  ? 'Welcome back! Sign in to continue.'
                  : 'Create your account to get started.'}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Configuration Banner if missing .env */}
          {!isConfigured && (
            <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-xs flex items-center space-x-2 font-medium">
              <Info className="w-4 h-4 text-indigo-500 shrink-0" />
              <span>Demo Mode Active: Click Sign In or Create Account to explore.</span>
            </div>
          )}

          {/* Error Banner */}
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Success Banner */}
          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Google Sign-In Option */}
          <div>
            <button
              type="button"
              onClick={handleGoogleAuth}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800/80 transition-colors flex items-center justify-center space-x-2.5 text-xs font-bold text-slate-800 dark:text-zinc-200 cursor-pointer shadow-2xs"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>Continue with Google</span>
            </button>

            {/* Equal top & bottom spacing divider */}
            <div className="my-4 relative flex items-center justify-center">
              <div className="border-t border-slate-200 dark:border-zinc-800 w-full" />
              <span className="bg-white dark:bg-[#141414] px-3 text-[11px] font-medium text-slate-400 dark:text-zinc-500 absolute">
                or email
              </span>
            </div>
          </div>

          {/* Mode Switcher */}
          <div className="flex items-center space-x-1 bg-slate-100 dark:bg-zinc-900 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => { setMode('signin'); setErrorMsg(null); setSuccessMsg(null); }}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                mode === 'signin'
                  ? 'bg-white dark:bg-zinc-950 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-zinc-400'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('signup'); setErrorMsg(null); setSuccessMsg(null); }}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                mode === 'signup'
                  ? 'bg-white dark:bg-zinc-950 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-zinc-400'
              }`}
            >
              Sign Up
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleAuth} className="space-y-4">
            
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="e.g. John Doe"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className={`w-full form-control-plain text-xs font-medium ${fullName ? 'pl-3' : 'pl-9'}`}
                  />
                  {!fullName && (
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  )}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full form-control-plain text-xs font-medium ${email ? 'pl-3' : 'pl-9'}`}
                />
                {!email && (
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`w-full form-control-plain text-xs font-medium ${password ? 'pl-3' : 'pl-9'}`}
                />
                {!password && (
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary py-2.5 text-xs font-bold flex items-center justify-center cursor-pointer"
            >
              <span>
                {loading ? 'Processing...' : mode === 'signin' ? 'Sign In' : 'Create Account'}
              </span>
            </button>
          </form>

        </div>
      </div>
    </ModalPortal>
  );
};
