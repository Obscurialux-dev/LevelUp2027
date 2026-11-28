/**
 * Typed Supabase client.
 *
 * The app is local-first: without Supabase env vars everything still works in
 * local-only mode, so this module degrades to `null` instead of crashing.
 * Only the anon/publishable key ever reaches the client (AGENTS.md); the
 * service-role key lives exclusively in Edge Function secrets.
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'
import type { Database } from '@/types/database.types'

const supabaseEnvSchema = z.object({
  VITE_SUPABASE_URL: z.string().url(),
  VITE_SUPABASE_ANON_KEY: z.string().min(1),
})

export interface SupabaseConfig {
  url: string
  anonKey: string
}

/** Parse and validate the public Supabase env; null when unconfigured. */
export function getSupabaseConfig(): SupabaseConfig | null {
  const parsed = supabaseEnvSchema.safeParse({
    VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
    VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
  })
  return parsed.success
    ? { url: parsed.data.VITE_SUPABASE_URL, anonKey: parsed.data.VITE_SUPABASE_ANON_KEY }
    : null
}

export function hasSupabaseConfig(): boolean {
  return getSupabaseConfig() !== null
}

let client: SupabaseClient<Database> | null = null

/**
 * Lazy singleton. Returns null when `VITE_SUPABASE_URL` /
 * `VITE_SUPABASE_ANON_KEY` are absent — callers must handle local-only mode.
 */
export function getSupabaseClient(): SupabaseClient<Database> | null {
  if (client) return client
  const config = getSupabaseConfig()
  if (!config) return null

  client = createClient<Database>(config.url, config.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  })
  return client
}
