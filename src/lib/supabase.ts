import { createClient, SupabaseClient } from '@supabase/supabase-js';

const STORAGE_URL_KEY = 'mm_cloud_supabase_url';
const STORAGE_ANON_KEY = 'mm_cloud_supabase_anon';
const DEFAULT_PUBLIC_URL = 'https://hgnagyomqdbbwwgxxdii.supabase.co';
const DEFAULT_PUBLIC_ANON = 'sb_publishable_XSyLcwdHrFrNLuX4a9aaFQ_frOUieUy';

/**
 * Returns configured Supabase URL and public publishable/anon key from build env vars,
 * user-saved local configuration, or the active public MoneyMate Supabase project.
 * Never stores or exposes service_role keys.
 */
export function getSupabaseConfig(): { url: string; anonKey: string } | null {
  const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

  if (
    envUrl &&
    envKey &&
    envUrl.startsWith('http') &&
    !envUrl.includes('czmrqkftvlkwbepdihmf')
  ) {
    return { url: envUrl.trim(), anonKey: envKey.trim() };
  }

  const localUrl = localStorage.getItem(STORAGE_URL_KEY);
  const localKey = localStorage.getItem(STORAGE_ANON_KEY);

  if (
    localUrl &&
    localKey &&
    localUrl.startsWith('http') &&
    !localUrl.includes('czmrqkftvlkwbepdihmf')
  ) {
    return { url: localUrl.trim(), anonKey: localKey.trim() };
  }

  return { url: DEFAULT_PUBLIC_URL, anonKey: DEFAULT_PUBLIC_ANON };
}

export function saveSupabaseConfig(url: string, anonKey: string): void {
  localStorage.setItem(STORAGE_URL_KEY, url.trim());
  localStorage.setItem(STORAGE_ANON_KEY, anonKey.trim());
  cachedClient = null;
}

export function clearSupabaseConfig(): void {
  localStorage.removeItem(STORAGE_URL_KEY);
  localStorage.removeItem(STORAGE_ANON_KEY);
  cachedClient = null;
}

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (cachedClient) return cachedClient;
  const config = getSupabaseConfig();
  if (!config) return null;

  cachedClient = createClient(config.url, config.anonKey, {
    auth: {
      flowType: 'pkce',
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: 'moneymate-auth-token',
    },
  });

  return cachedClient;
}
