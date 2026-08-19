import { createClient } from '@supabase/supabase-js';

const getNormalizedSupabaseUrl = (rawUrl?: string): string => {
  if (!rawUrl) return '';
  let url = rawUrl.trim();
  if (url.includes('supabase.com/dashboard/project/')) {
    const ref = url.split('supabase.com/dashboard/project/')[1]?.split('/')[0]?.split('?')[0];
    if (ref) return `https://${ref}.supabase.co`;
  }
  return url;
};

const supabaseUrl = getNormalizedSupabaseUrl(import.meta.env.VITE_SUPABASE_URL);
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key'
);

export const isSupabaseConfigured = (): boolean => {
  return Boolean(
    supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl !== 'https://placeholder.supabase.co' &&
    !supabaseAnonKey.includes('your-anon-public-key')
  );
};
