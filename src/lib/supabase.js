import { createClient } from '@supabase/supabase-js';

function readViteEnv() {
  try {
    return typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
  } catch {
    return {};
  }
}

const env = readViteEnv();
const supabaseUrl = String(env.VITE_SUPABASE_URL || '').trim();
const supabasePublishableKey = String(env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();

export function getSupabaseEnvStatus() {
  const urlPresent = supabaseUrl.length > 0;
  const keyPresent = supabasePublishableKey.length > 0;
  const configured = urlPresent && keyPresent;
  return {
    configured,
    urlPresent,
    keyPresent,
    reason: configured
      ? 'Supabase client configured from environment variables.'
      : 'Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY environment variable.'
  };
}

export const supabase =
  supabaseUrl && supabasePublishableKey
    ? createClient(supabaseUrl, supabasePublishableKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      })
    : null;

// Ephemeral client without session persistence for Admin-initiated Student/Faculty account provisioning
export function createEphemeralAuthClient() {
  if (!supabaseUrl || !supabasePublishableKey) return null;
  return createClient(supabaseUrl, supabasePublishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey: 'smarttime-ephemeral-provisioning'
    }
  });
}

export async function verifySupabaseSession() {
  if (!supabase) {
    return { ok: false, configured: false, session: null, error: 'Supabase environment variables are not configured.' };
  }
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      return { ok: false, configured: true, session: null, error: error.message };
    }
    return { ok: true, configured: true, session: data?.session || null };
  } catch (err) {
    return { ok: false, configured: true, session: null, error: err?.message || 'Unable to verify Supabase session.' };
  }
}
