import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

/**
 * Isolated Student Supabase Client (`dawam-student-auth` in localStorage)
 */
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        storageKey: 'dawam-student-auth',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

/**
 * Strictly Isolated Owner Admin Supabase Client (`dawam-owner-admin-auth` in localStorage)
 * Separate storageKey guarantees Student login on `/` NEVER overwrites Owner Admin JWT on `/admin`,
 * and Admin stays smoothly signed in across page refreshes!
 */
export const adminSupabase = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        storageKey: 'dawam-owner-admin-auth',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null;
