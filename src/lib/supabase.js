import { createClient } from '@supabase/supabase-js'

// The Supabase client wants the BARE project URL (https://xxx.supabase.co).
// Defensively strip trailing slashes and an accidental "/rest/v1" suffix so a
// pasted "...supabase.co/rest/v1/" still works instead of producing a doubled path.
function normalizeUrl(u) {
  if (!u) return u
  return u
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/rest\/v1$/i, '')
    .replace(/\/+$/, '')
}

const url = normalizeUrl(import.meta.env.VITE_SUPABASE_URL)
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY

// Surfaced clearly instead of a cryptic runtime failure deep in a query.
export const isSupabaseConfigured = Boolean(url && anon)

if (!isSupabaseConfigured) {
  // eslint-disable-next-line no-console
  console.error(
    'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY ' +
      'in .env.local (local) or in Cloudflare Pages build variables (production).',
  )
}

// A harmless placeholder client so imports don't crash before configuration;
// every real call goes through api.js which checks isSupabaseConfigured.
export const supabase = createClient(
  url || 'https://placeholder.supabase.co',
  anon || 'placeholder-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: false, // no user sessions (no-login app)
      detectSessionInUrl: false,
    },
  },
)
