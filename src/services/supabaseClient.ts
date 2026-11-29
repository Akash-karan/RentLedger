import { createClient } from '@supabase/supabase-js';

const getNormalizedSupabaseUrl = (rawUrl?: string): string => {
  if (!rawUrl) return '';
  let url = rawUrl.trim().replace(/\/+$/, '');
  if (url.includes('supabase.com/dashboard/project/')) {
    const ref = url.split('supabase.com/dashboard/project/')[1]?.split('/')[0]?.split('?')[0];
    if (ref) return `https://${ref}.supabase.co`;
  }
  return url;
};

/** Error returned in the URL by an auth email link (expired/used link, denied OAuth, ...). */
const readAuthUrlError = (): string | null => {
  if (typeof window === 'undefined') return null;
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const query = new URLSearchParams(window.location.search);
  const code = hash.get('error_code') || query.get('error_code');
  const description = hash.get('error_description') || query.get('error_description');
  if (!code && !description && !hash.get('error') && !query.get('error')) return null;
  if (code === 'otp_expired') return 'That link has expired or was already used. Please request a new one.';
  if (code === 'access_denied' || hash.get('error') === 'access_denied') return 'Sign-in was cancelled or denied.';
  return 'Sign-in failed. Please try again.';
};

export const initialAuthUrlError = readAuthUrlError();

export const supabaseUrl = getNormalizedSupabaseUrl(import.meta.env.VITE_SUPABASE_URL);
export const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);

export const isSupabaseConfigured = (): boolean => {
  return Boolean(
    supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl !== 'https://placeholder.supabase.co' &&
    !supabaseAnonKey.includes('your-anon-public-key')
  );
};
