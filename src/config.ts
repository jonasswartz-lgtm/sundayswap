/** Change the app's name here (and in index.html + vite.config.ts manifest). */
export const APP_NAME = 'Ladle One'

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

/** Without Supabase settings the app runs as a local demo with sample families. */
export const DEMO_MODE = !SUPABASE_URL || !SUPABASE_KEY
