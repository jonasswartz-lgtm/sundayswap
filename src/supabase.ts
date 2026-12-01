import { createClient } from '@supabase/supabase-js'
import { DEMO_MODE, SUPABASE_KEY, SUPABASE_URL } from './config'

export const supabase = DEMO_MODE ? null : createClient(SUPABASE_URL!, SUPABASE_KEY!)

/** Turn a Supabase/Postgres error into a sentence for the user. */
export function errorText(e: unknown): string {
  if (e && typeof e === 'object' && 'message' in e) return String((e as { message: unknown }).message)
  return 'Something went wrong. Try again.'
}
