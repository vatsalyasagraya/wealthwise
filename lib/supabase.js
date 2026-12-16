import { createBrowserClient } from '@supabase/ssr'

// Browser-side Supabase client. @supabase/ssr keeps the session in cookies
// (not just localStorage), so middleware.js can see who is signed in.
//
// Env vars must start with NEXT_PUBLIC_ to reach the browser. The fallbacks
// only let `next build` run without a .env file; real requests need real values.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://localhost:54321'
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'missing-anon-key'

if (typeof window !== 'undefined' && !process.env.NEXT_PUBLIC_SUPABASE_URL) {
  console.warn('WealthWise: NEXT_PUBLIC_SUPABASE_URL is not set. Copy .env.example to .env.local.')
}

export const supabase = createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY)
