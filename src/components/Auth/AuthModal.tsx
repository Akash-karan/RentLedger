import React, { useEffect, useState } from 'react';
import { Mail, Lock, User, X, CheckCircle2, AlertCircle, Info, Check, ArrowLeft } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../services/supabaseClient';
import {
  AppUser,
  EMAIL_REGEX,
  PASSWORD_RULES,
  authService,
  friendlyAuthError,
  isDemoMode,
  isStrongPassword,
} from '../../services/authService';
import { ModalPortal } from '../Common/ModalPortal';
import { ModalOverlay } from '../Common/ModalOverlay';
import { Button } from '../Common/Button';

type Mode = 'signin' | 'signup' | 'forgot' | 'check-email';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Called only in local demo mode; cloud sign-ins arrive through onAuthStateChange. */
  onDemoSignIn: (user: AppUser) => void;
  initialMessage?: string | null;
}

const RESEND_COOLDOWN_SECONDS = 60;

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onDemoSignIn, initialMessage }) => {
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [googleEnabled, setGoogleEnabled] = useState<boolean | null>(null);
  const [authReachable, setAuthReachable] = useState(true);

  const isConfigured = isSupabaseConfigured();
  const demo = isDemoMode();
  const unavailable = !isConfigured && !demo;

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setInfoMsg(initialMessage || null);
    if (isConfigured) {
      authService.getEnabledProviders().then((p) => {
        setAuthReachable(p.reachable);
        // Unknown (settings endpoint refused) -> keep the button and let Supabase report errors.
        setGoogleEnabled(p.google ?? true);
      });
    }
  }, [isOpen]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  if (!isOpen) return null;

  const switchMode = (next: Mode) => {
    setMode(next);
    setErrorMsg(null);
    setInfoMsg(null);
    setNeedsVerification(false);
    setPassword('');
  };

  const normalizedEmail = email.trim().toLowerCase();
  const redirectTo = window.location.origin;

  const handleGoogleAuth = async () => {
    setErrorMsg(null);
    if (!isConfigured) {
      setErrorMsg('Google sign-in needs the cloud backend, which is not configured in this environment.');
      return;
    }
    if (!authReachable || googleEnabled === null) {
      const p = await authService.getEnabledProviders();
      setAuthReachable(p.reachable);
      if (!p.reachable) {
        setErrorMsg("Can't reach the server. Check your internet connection and try again.");
        return;
      }
      if (p.google === false) {
        setGoogleEnabled(false);
        return;
      }
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, queryParams: { prompt: 'select_account' } },
    });
    if (error) {
      setErrorMsg(friendlyAuthError(error));
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!EMAIL_REGEX.test(normalizedEmail) || resendCooldown > 0) return;
    setLoading(true);
    setErrorMsg(null);
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: normalizedEmail,
      options: { emailRedirectTo: redirectTo },
    });
    setLoading(false);
    if (error) {
      setErrorMsg(friendlyAuthError(error));
      return;
    }
    setResendCooldown(RESEND_COOLDOWN_SECONDS);
    setInfoMsg(`We sent a new verification link to ${normalizedEmail}.`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setNeedsVerification(false);

    if (!EMAIL_REGEX.test(normalizedEmail) || normalizedEmail.length > 254) {
      setErrorMsg('Enter a valid email address.');
      return;
    }

    if (mode === 'forgot') {
      setLoading(true);
      const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, { redirectTo });
      setLoading(false);
      if (error && (error.status === 429 || /fetch/i.test(error.message))) {
        setErrorMsg(friendlyAuthError(error));
        return;
      }
      // Same message whether or not the account exists, so emails can't be probed.
      setInfoMsg(`If an account exists for ${normalizedEmail}, a password reset link is on its way.`);
      return;
    }

    if (mode === 'signup') {
      if (!fullName.trim()) {
        setErrorMsg('Enter your full name.');
        return;
      }
      if (!isStrongPassword(password)) {
        setErrorMsg('Password must be 8–72 characters and include a letter and a number.');
        return;
      }
    } else if (!password) {
      setErrorMsg('Enter your password.');
      return;
    }

    if (demo) {
      onDemoSignIn(authService.signInDemo(normalizedEmail, fullName));
      onClose();
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signin') {
        const { data, error } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
        if (error) {
          if (error.code === 'email_not_confirmed' || /email not confirmed/i.test(error.message)) {
            setNeedsVerification(true);
          }
          setErrorMsg(friendlyAuthError(error));
          return;
        }
        if (data.user && !data.user.email_confirmed_at) {
          await supabase.auth.signOut();
          setNeedsVerification(true);
          setErrorMsg('Please verify your email before signing in.');
          return;
        }
        onClose();
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: { emailRedirectTo: redirectTo, data: { full_name: fullName.trim() } },
      });
      if (error) {
        setErrorMsg(friendlyAuthError(error));
        return;
      }
      // With email confirmation on, Supabase returns a user with no identities for an existing email.
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setErrorMsg('An account with this email already exists. Sign in, or reset your password.');
        return;
      }
      if (data.session && data.user?.email_confirmed_at) {
        onClose();
        return;
      }
      if (data.session) await supabase.auth.signOut();
      setMode('check-email');
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      setErrorMsg(friendlyAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const title =
    mode === 'signin' ? 'Sign In'
      : mode === 'signup' ? 'Create Account'
        : mode === 'forgot' ? 'Reset Password'
          : 'Check Your Email';

  return (
    <ModalPortal>
      <ModalOverlay onClose={onClose}>
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
          className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-fadeIn relative"
        >
          
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800/80 pb-4">
            <div className="flex items-center gap-2">
              {(mode === 'forgot' || mode === 'check-email') && (
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  aria-label="Back to sign in"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
              <h2 id="auth-modal-title" className="font-outfit text-xl font-extrabold text-slate-900 dark:text-white">
                {title}
              </h2>
            </div>
            <button
              onClick={onClose}
              aria-label="Close"
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {demo && (
            <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-xs flex items-center space-x-2 font-medium">
              <Info className="w-4 h-4 text-indigo-500 shrink-0" />
              <span>Local demo mode (development only). No real accounts; data stays in this browser.</span>
            </div>
          )}

          {unavailable && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Sign-in is temporarily unavailable. Please try again later.</span>
            </div>
          )}

          {/* Error Banner */}
          {errorMsg && (
            <div role="alert" className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold space-y-2">
              <div className="flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
              {needsVerification && (
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={loading || resendCooldown > 0}
                  className="underline cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {resendCooldown > 0 ? `Resend verification email (${resendCooldown}s)` : 'Resend verification email'}
                </button>
              )}
            </div>
          )}

          {/* Info Banner */}
          {infoMsg && (
            <div role="status" className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{infoMsg}</span>
            </div>
          )}

          {mode === 'check-email' ? (
            <div className="space-y-4 text-center">
              <div className="mx-auto w-12 h-12 rounded-2xl bg-slate-100 dark:bg-zinc-900 flex items-center justify-center">
                <Mail className="w-6 h-6 text-slate-700 dark:text-zinc-300" />
              </div>
              <p className="text-sm text-slate-600 dark:text-zinc-400 leading-relaxed">
                We sent a verification link to <strong className="text-slate-900 dark:text-white">{normalizedEmail}</strong>.
                Open it to activate your account, then sign in.
              </p>
              <p className="text-xs text-slate-400 dark:text-zinc-500">Can't find it? Check your spam folder.</p>
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                disabled={loading || resendCooldown > 0}
                onClick={handleResendVerification}
              >
                {resendCooldown > 0 ? `Resend email in ${resendCooldown}s` : 'Resend verification email'}
              </Button>
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="text-xs font-bold text-slate-700 dark:text-zinc-300 hover:underline cursor-pointer"
              >
                Back to sign in
              </button>
            </div>
          ) : (
            <>
              {mode !== 'forgot' && googleEnabled !== false && !demo && (
                <div>
                  <button
                    type="button"
                    onClick={handleGoogleAuth}
                    disabled={loading || unavailable}
                    className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800/80 transition-colors flex items-center justify-center space-x-2.5 text-xs font-bold text-slate-800 dark:text-zinc-200 cursor-pointer shadow-2xs disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                    </svg>
                    <span>Continue with Google</span>
                  </button>

                  <div className="my-4 relative flex items-center justify-center">
                    <div className="border-t border-slate-200 dark:border-zinc-800 w-full" />
                    <span className="bg-white dark:bg-[#141414] px-3 text-[11px] font-medium text-slate-400 dark:text-zinc-500 absolute">
                      or email
                    </span>
                  </div>
                </div>
              )}

              {mode !== 'forgot' && (
                <div className="flex items-center space-x-1 bg-slate-100 dark:bg-zinc-900 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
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
                    onClick={() => switchMode('signup')}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                      mode === 'signup'
                        ? 'bg-white dark:bg-zinc-950 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-zinc-400'
                    }`}
                  >
                    Sign Up
                  </button>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {mode === 'forgot' && (
                  <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                    Enter the email you signed up with and we'll send you a link to choose a new password.
                  </p>
                )}

                {mode === 'signup' && (
                  <div>
                    <label htmlFor="auth-name" className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                      Full Name
                    </label>
                    <div className="relative">
                      <input
                        id="auth-name"
                        type="text"
                        required
                        maxLength={120}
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
                  <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <input
                      id="auth-email"
                      type="email"
                      required
                      maxLength={254}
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

                {mode !== 'forgot' && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                        Password
                      </label>
                      {mode === 'signin' && !demo && (
                        <button
                          type="button"
                          onClick={() => switchMode('forgot')}
                          className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        id="auth-password"
                        type="password"
                        required
                        maxLength={72}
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
                    {mode === 'signup' && (
                      <ul className="mt-2 grid grid-cols-3 gap-1">
                        {PASSWORD_RULES.map((rule) => {
                          const ok = rule.test(password);
                          return (
                            <li
                              key={rule.id}
                              className={`flex items-center gap-1 text-[10px] font-semibold ${
                                ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-zinc-500'
                              }`}
                            >
                              <Check className="w-3 h-3 shrink-0" />
                              {rule.label}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  disabled={loading || unavailable}
                  className="w-full"
                >
                  {loading
                    ? 'Please wait...'
                    : mode === 'signin' ? 'Sign In'
                      : mode === 'signup' ? 'Create Account'
                        : 'Send Reset Link'}
                </Button>
              </form>
            </>
          )}

        </div>
      </ModalOverlay>
    </ModalPortal>
  );
};
