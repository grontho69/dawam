import {
  claimSingleDeviceLock,
  releaseSingleDeviceLock,
} from './deviceLock';
import { adminSupabase, isSupabaseConfigured, supabase } from './supabaseClient';
import { PlanTier, UserRole } from '../store/useDawamStore';

export interface ServerUserSession {
  id: string;
  email: string;
  fullName: string;
  institution: string;
  department: string;
  semester: string;
  role: UserRole;
  planTier: PlanTier;
  // Bug #4 Fix: Server-persisted prayer & study preferences
  city: string;
  lat: number;
  lng: number;
  method: string;
  madhab: 'Hanafi' | 'Shafi';
  hijriOffset: number;
  wrapUpMinutes: number;
  dailyGoalMinutes: number;
  excusedMode: boolean;
  activeDeviceLabel?: string;
  // Migration 004 optional reward & leaderboard fields
  barakahXp?: number;
  streakFreezes?: number;
  unlockedSceneries?: string[];
  activeScenery?: string;
  leaderboardVisible?: boolean;
}

const DEFAULT_PREFS = {
  city: 'Dhaka',
  lat: 23.8103,
  lng: 90.4125,
  method: 'Karachi',
  madhab: 'Hanafi' as const,
  hijriOffset: 0,
  wrapUpMinutes: 15,
  dailyGoalMinutes: 180,
  excusedMode: false,
};

/**
 * Real Production Authentication Service powered by Supabase Auth + Single-Device Lock.
 */

export async function signUpWithEmail(
  email: string,
  password: string,
  fullName: string
): Promise<{ user: ServerUserSession | null; error?: string; needsEmailConfirm?: boolean }> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      user: null,
      error:
        'Supabase Auth কানেক্ট করা নেই। .env.local ফাইলে VITE_SUPABASE_URL ও VITE_SUPABASE_ANON_KEY যুক্ত করুন।',
    };
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  });

  if (error) return { user: null, error: error.message };
  if (!data.user) return { user: null, error: 'অ্যাকাউন্ট তৈরি করা যায়নি।' };

  if (!data.session) {
    return { user: null, needsEmailConfirm: true };
  }

  const claim = await claimSingleDeviceLock();
  if (!claim.allowed) {
    await supabase.auth.signOut();
    return { user: null, error: claim.error };
  }

  const profile = await fetchServerProfile(data.user.id, email, fullName);
  return { user: profile };
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<{ user: ServerUserSession | null; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      user: null,
      error:
        'Supabase Auth কানেক্ট করা নেই। .env.local ফাইলে আপনার Supabase প্রজেক্টের URL ও Anon Key সেট করুন।',
    };
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { user: null, error: error.message };
  if (!data.user) return { user: null, error: 'লগইন ব্যর্থ হয়েছে।' };

  // Strict Single-Device Lock check: block if account is already logged in on another device
  const claim = await claimSingleDeviceLock();
  if (!claim.allowed) {
    await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    return { user: null, error: claim.error };
  }

  const profile = await fetchServerProfile(
    data.user.id,
    data.user.email ?? email,
    (data.user.user_metadata?.full_name as string) || 'Student'
  );
  return { user: profile };
}

export async function signInWithGoogle(): Promise<{ error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      error: 'Google লগইনের জন্য Supabase প্রজেক্ট কানেক্ট করে Google OAuth এনাবল করতে হবে।',
    };
  }
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
    },
  });
  return error ? { error: error.message } : {};
}

export async function signOutAuth(): Promise<void> {
  // Release single-device lock BEFORE revoking Supabase JWT
  await releaseSingleDeviceLock();
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut().catch(() => {});
  }
}

export async function fetchServerProfile(
  userId: string,
  fallbackEmail: string,
  fallbackName: string
): Promise<ServerUserSession> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      id: userId,
      email: fallbackEmail,
      fullName: fallbackName,
      institution: '',
      department: '',
      semester: '',
      role: 'student',
      planTier: 'free',
      ...DEFAULT_PREFS,
    };
  }

  // Bug #4 Fix: Fetch ALL prayer & study settings stored in `profiles`
  const { data } = await supabase
    .from('profiles')
    .select(
      'id, email, full_name, institution, department, semester_or_class, role, plan_tier, city, latitude, longitude, calculation_method, madhab, hijri_offset, wrap_up_minutes, daily_goal_minutes, excused_mode, active_device_label'
    )
    .eq('id', userId)
    .maybeSingle();

  if (!data) {
    return {
      id: userId,
      email: fallbackEmail,
      fullName: fallbackName,
      institution: '',
      department: '',
      semester: '',
      role: 'student',
      planTier: 'free',
      ...DEFAULT_PREFS,
    };
  }

  // Optional Migration 004 fields queried separately so pre-migration DBs never error
  let rewardsExtra: Partial<ServerUserSession> = {};
  try {
    const { data: rew } = await supabase
      .from('profiles')
      .select('barakah_xp, streak_freezes, unlocked_sceneries, active_scenery, leaderboard_visible')
      .eq('id', userId)
      .maybeSingle();
    if (rew) {
      rewardsExtra = {
        barakahXp: typeof rew.barakah_xp === 'number' ? rew.barakah_xp : undefined,
        streakFreezes: typeof rew.streak_freezes === 'number' ? rew.streak_freezes : undefined,
        unlockedSceneries: Array.isArray(rew.unlocked_sceneries)
          ? (rew.unlocked_sceneries as string[])
          : undefined,
        activeScenery: typeof rew.active_scenery === 'string' ? rew.active_scenery : undefined,
        leaderboardVisible:
          typeof rew.leaderboard_visible === 'boolean' ? rew.leaderboard_visible : undefined,
      };
    }
  } catch {
    // Migration 004 not applied yet — gracefully continue with local defaults
  }

  return {
    id: data.id,
    email: data.email || fallbackEmail,
    fullName: data.full_name || fallbackName,
    institution: data.institution || '',
    department: data.department || '',
    semester: data.semester_or_class || '',
    role: data.role === 'admin' ? 'admin' : 'student',
    planTier: (data.plan_tier as PlanTier) || 'free',
    city: data.city || DEFAULT_PREFS.city,
    lat: typeof data.latitude === 'number' ? data.latitude : DEFAULT_PREFS.lat,
    lng: typeof data.longitude === 'number' ? data.longitude : DEFAULT_PREFS.lng,
    method: data.calculation_method || DEFAULT_PREFS.method,
    madhab: data.madhab === 'Shafi' ? 'Shafi' : 'Hanafi',
    hijriOffset: typeof data.hijri_offset === 'number' ? data.hijri_offset : DEFAULT_PREFS.hijriOffset,
    wrapUpMinutes:
      typeof data.wrap_up_minutes === 'number' ? data.wrap_up_minutes : DEFAULT_PREFS.wrapUpMinutes,
    dailyGoalMinutes:
      typeof data.daily_goal_minutes === 'number'
        ? data.daily_goal_minutes
        : DEFAULT_PREFS.dailyGoalMinutes,
    excusedMode: Boolean(data.excused_mode),
    activeDeviceLabel: data.active_device_label || undefined,
    ...rewardsExtra,
  };
}

/**
 * Isolated Owner Admin Authentication (`/admin`) using dedicated `adminSupabase` client
 * so student login on `/` NEVER overwrites the Owner Admin JWT!
 */
export async function authenticateOwnerAdmin(
  email: string,
  password: string
): Promise<{ ok: boolean; adminEmail?: string; error?: string }> {
  if (isSupabaseConfigured && adminSupabase) {
    const { data, error } = await adminSupabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      return { ok: false, error: error?.message || 'Invalid admin credentials.' };
    }

    const { data: prof, error: profErr } = await adminSupabase
      .from('profiles')
      .select('email, role')
      .eq('id', data.user.id)
      .maybeSingle();

    if (profErr || !prof || prof.role !== 'admin') {
      await adminSupabase.auth.signOut();
      return {
        ok: false,
        error: 'Access Denied: এই অ্যাকাউন্টটির Admin পারমিশন নেই (role != admin)।',
      };
    }
    return { ok: true, adminEmail: prof.email || email };
  }

  const expectedEmail = (import.meta.env.VITE_OWNER_EMAIL as string) || 'admin@dawam.app';
  const expectedPass = (import.meta.env.VITE_OWNER_LOCAL_KEY as string) || 'dawam-owner-2026';

  if (email.trim().toLowerCase() === expectedEmail.toLowerCase() && password === expectedPass) {
    return { ok: true, adminEmail: expectedEmail };
  }

  return {
    ok: false,
    error: `ভুল অ্যাডমিন ইমেইল বা পাসওয়ার্ড।`,
  };
}

export async function getActiveAdminSession(): Promise<string | null> {
  if (!isSupabaseConfigured || !adminSupabase) return null;
  const { data } = await adminSupabase.auth.getSession();
  const user = data.session?.user;
  if (!user) return null;

  const { data: prof } = await adminSupabase
    .from('profiles')
    .select('email, role')
    .eq('id', user.id)
    .maybeSingle();

  if (prof?.role === 'admin') {
    return prof.email || user.email || null;
  }
  await adminSupabase.auth.signOut().catch(() => {});
  return null;
}

export async function signOutOwnerAdmin(): Promise<void> {
  if (isSupabaseConfigured && adminSupabase) {
    await adminSupabase.auth.signOut({ scope: 'local' }).catch(() => {});
  }
}
