import type { User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured, supabaseUrl, supabaseAnonKey } from './supabaseClient';

export interface OwnerProfile {
  name: string;
  phone: string;
  location: string;
}

/** Minimal user shape used across the app (a Supabase user or a local demo user). */
export type AppUser = Pick<User, 'id' | 'email' | 'user_metadata'> & Partial<User>;

const DEMO_USER_KEY = 'rentledger_demo_user';

export const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { id: 'letter', label: 'Contains a letter', test: (p: string) => /[A-Za-z]/.test(p) },
  { id: 'number', label: 'Contains a number', test: (p: string) => /\d/.test(p) },
];

export const isStrongPassword = (password: string): boolean =>
  password.length <= 72 && PASSWORD_RULES.every((rule) => rule.test(password));

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Local demo accounts exist only for development without a Supabase project.
 * Production builds never fall back to them.
 */
export const isDemoMode = (): boolean => !isSupabaseConfigured() && import.meta.env.DEV;

export const authService = {
  getDemoUser(): AppUser | null {
    if (!isDemoMode()) return null;
    try {
      const raw = localStorage.getItem(DEMO_USER_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed.id === 'string' && typeof parsed.email === 'string' ? parsed : null;
    } catch {
      return null;
    }
  },

  signInDemo(email: string, fullName?: string): AppUser {
    const normalized = email.trim().toLowerCase();
    const existing = this.getDemoUser();
    const user: AppUser = existing && existing.email === normalized
      ? existing
      : {
          id: `demo-${normalized.replace(/[^a-z0-9]/g, '_')}`,
          email: normalized,
          user_metadata: fullName ? { full_name: fullName.trim() } : {},
        };
    localStorage.setItem(DEMO_USER_KEY, JSON.stringify(user));
    return user;
  },

  clearDemoUser(): void {
    localStorage.removeItem(DEMO_USER_KEY);
  },

  isVerified(user: Partial<User> | null | undefined): boolean {
    return Boolean(user && user.email_confirmed_at);
  },

  getProfile(user: AppUser | null): OwnerProfile {
    const meta = (user?.user_metadata || {}) as Record<string, unknown>;
    const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
    return {
      name: text(meta.full_name) || text(meta.name),
      phone: text(meta.phone),
      location: text(meta.location),
    };
  },

  isProfileComplete(user: AppUser | null): boolean {
    const p = this.getProfile(user);
    return Boolean(p.name && p.phone && p.location);
  },

  /** Persists the owner profile on the account (Supabase user metadata) so it follows the user across devices. */
  async saveProfile(user: AppUser, profile: OwnerProfile): Promise<AppUser> {
    const data = { full_name: profile.name.trim(), phone: profile.phone.trim(), location: profile.location.trim() };
    if (isSupabaseConfigured()) {
      const { data: result, error } = await supabase.auth.updateUser({ data });
      if (error || !result.user) throw new Error('Could not save your profile. Please try again.');
      return result.user;
    }
    const updated: AppUser = { ...user, user_metadata: { ...(user.user_metadata || {}), ...data } };
    localStorage.setItem(DEMO_USER_KEY, JSON.stringify(updated));
    return updated;
  },

  /** Which OAuth providers are switched on, or `reachable: false` when the auth server can't be contacted. */
  async getEnabledProviders(): Promise<{ reachable: boolean; google: boolean | null }> {
    if (!isSupabaseConfigured()) return { reachable: false, google: null };
    try {
      const res = await fetch(`${supabaseUrl}/auth/v1/settings`, { headers: { apikey: supabaseAnonKey } });
      if (!res.ok) return { reachable: true, google: null };
      const json = await res.json();
      return { reachable: true, google: Boolean(json?.external?.google) };
    } catch {
      return { reachable: false, google: null };
    }
  },

  /** Removes data earlier versions stored in the browser (plaintext passwords, an email API key). */
  purgeLegacyBrowserSecrets(): void {
    try {
      localStorage.removeItem('rentledger_registered_accounts_v1');
      localStorage.removeItem('rentledger_resend_api_key');
      localStorage.removeItem('rentledger_owner_profile_v1');
      localStorage.removeItem('rentledger_property_invites_v1');
      localStorage.removeItem('rentledger_property_shares_v1');
      localStorage.removeItem('rentledger_houses_v3');
      localStorage.removeItem('rentledger_payments_v3');
      if (!isDemoMode()) localStorage.removeItem(DEMO_USER_KEY);
    } catch {
      // Storage unavailable (private mode) – nothing to clean.
    }
  },
};

/** Maps Supabase auth errors to messages that are safe and useful to show. */
export const friendlyAuthError = (error: unknown): string => {
  const e = error as { message?: string; code?: string; status?: number } | null;
  const msg = (e?.message || '').toLowerCase();
  const code = e?.code || '';

  if (code === 'invalid_credentials' || msg.includes('invalid login credentials')) return 'Incorrect email or password.';
  if (code === 'email_not_confirmed' || msg.includes('email not confirmed')) return 'Please verify your email before signing in.';
  if (code === 'user_already_exists' || msg.includes('already registered')) return 'An account with this email already exists. Sign in instead.';
  if (code === 'weak_password' || msg.includes('password should')) return e?.message || 'Choose a stronger password.';
  if (code === 'same_password') return 'Your new password must be different from the old one.';
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || e?.status === 429 || msg.includes('rate limit')) {
    return 'Too many attempts. Please wait a minute and try again.';
  }
  if (code === 'signup_disabled' || msg.includes('signups not allowed')) return 'New sign-ups are currently disabled.';
  if (msg.includes('provider is not enabled') || code === 'provider_disabled') return 'Google sign-in is not enabled yet.';
  if (msg.includes('failed to fetch') || msg.includes('network') || msg.includes('fetch')) {
    return "Can't reach the server. Check your internet connection and try again.";
  }
  if (code === 'session_not_found' || code === 'refresh_token_not_found') return 'Your session expired. Please sign in again.';
  return 'Something went wrong. Please try again.';
};
