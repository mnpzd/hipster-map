import { createClient, type User as SupabaseUser } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY in .env')
}

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    storage: localStorage,
    storageKey: 'sb-hipster-map-auth-token',
  },
})

// ------------------------------------------------------------------
// Type exports
// ------------------------------------------------------------------

/**
 * Re-export Supabase User type for auth functions.
 */
export type User = SupabaseUser

/**
 * Map a Supabase auth User to our internal User type.
 */
export function supabaseUserToUser(u: SupabaseUser): { id: string; email: string; name?: string; createdAt: string } {
  const metadata = u.user_metadata || {}
  return {
    id: u.id,
    email: u.email ?? '',
    name: typeof metadata.name === 'string' ? metadata.name : undefined,
    createdAt: u.created_at ?? new Date().toISOString(),
  }
}

/**
 * Place row as stored in Supabase.
 */
export type PlacesRow = {
  id: string
  user_id: string
  name: string
  note: string
  lat: number
  lng: number
  created_at: string
  updated_at: string
}
