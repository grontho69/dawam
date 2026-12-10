import { adminSupabase, isSupabaseConfigured, supabase } from './supabaseClient';

const DEVICE_ID_KEY = 'dawam_unique_device_id_v1';
const SESSION_TOKEN_KEY = 'dawam_active_session_token_v1';

// In-flight guard so concurrent login + onAuthStateChange calls NEVER race and overwrite tokens
let inflightClaim: Promise<DeviceClaimResult> | null = null;

/**
 * Generates or retrieves a persistent unique ID for this exact browser/mobile device.
 */
export function getOrCreateDeviceId(): string {
  try {
    let existing = localStorage.getItem(DEVICE_ID_KEY);
    if (!existing) {
      existing =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(DEVICE_ID_KEY, existing);
    }
    return existing;
  } catch {
    return `dev-ephemeral-${Date.now()}`;
  }
}

export function getDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Unknown Device';
  const ua = navigator.userAgent;
  const isAndroid = /Android/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isWindows = /Windows/i.test(ua);
  const isMac = /Macintosh/i.test(ua);
  const isLinux = /Linux/i.test(ua);

  const os = isAndroid
    ? 'Android Phone'
    : isIOS
    ? 'iPhone / iPad'
    : isWindows
    ? 'Windows PC'
    : isMac
    ? 'Mac'
    : isLinux
    ? 'Linux PC'
    : 'Web Device';

  const browser = /Edg/i.test(ua)
    ? 'Edge'
    : /Chrome/i.test(ua)
    ? 'Chrome'
    : /Firefox/i.test(ua)
    ? 'Firefox'
    : /Safari/i.test(ua)
    ? 'Safari'
    : 'Browser';

  return `${browser} on ${os}`;
}

export function getStoredSessionToken(): string | null {
  try {
    return localStorage.getItem(SESSION_TOKEN_KEY);
  } catch {
    return null;
  }
}

function getOrCreateSessionToken(): string {
  const existing = getStoredSessionToken();
  if (existing) return existing;
  const token =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `sess-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  try {
    localStorage.setItem(SESSION_TOKEN_KEY, token);
  } catch {
    // ignore
  }
  return token;
}

export function clearStoredSessionToken(): void {
  try {
    localStorage.removeItem(SESSION_TOKEN_KEY);
  } catch {
    // ignore
  }
}

export interface DeviceClaimResult {
  allowed: boolean;
  lockedDevice?: string;
  error?: string;
}

/**
 * Atomically claims the single-device lock on Supabase via RPC `claim_device_session`.
 * - Deduplicates concurrent calls so localStorage token and DB token ALWAYS match!
 * - Blocks login if a DIFFERENT phone/browser holds an active session for this account.
 */
export async function claimSingleDeviceLock(): Promise<DeviceClaimResult> {
  if (!isSupabaseConfigured || !supabase) {
    return { allowed: true };
  }

  if (inflightClaim) {
    return inflightClaim;
  }

  inflightClaim = (async (): Promise<DeviceClaimResult> => {
    const deviceId = getOrCreateDeviceId();
    const deviceLabel = getDeviceLabel();
    const sessionToken = getOrCreateSessionToken();

    const { data, error } = await supabase.rpc('claim_device_session', {
      p_device_id: deviceId,
      p_device_label: deviceLabel,
      p_session_token: sessionToken,
    });

    if (error) {
      if (error.message.includes('claim_device_session')) {
        return { allowed: true };
      }
      return { allowed: false, error: error.message };
    }

    const result = data as { allowed?: boolean; locked_device?: string; reason?: string } | null;
    if (result && result.allowed === false) {
      clearStoredSessionToken();
      return {
        allowed: false,
        lockedDevice: result.locked_device || 'অন্য একটি ডিভাইস',
        error: `এই অ্যাকাউন্টটি ইতিমধ্যে "${result.locked_device || 'অন্য একটি ডিভাইস'}"-এ লগইন করা আছে। নতুন ডিভাইসে লগইন করতে আগে আগের ডিভাইস থেকে লগআউট করুন (অথবা অ্যাডমিনের মাধ্যমে ডিভাইস রিসেট করুন)।`,
      };
    }

    return { allowed: true };
  })();

  try {
    return await inflightClaim;
  } finally {
    inflightClaim = null;
  }
}

/**
 * Verifies this device still owns the active session on refresh / tab focus.
 * Note: If the same device was logged in before token existed, re-claims cleanly without kicking out!
 */
export async function verifyCurrentDeviceLock(): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return true;
  const deviceId = getOrCreateDeviceId();
  const token = getStoredSessionToken();

  if (!token) {
    // Attempt to claim with this exact deviceId (succeeds only if DB is unlocked OR locked to this same deviceId)
    const claim = await claimSingleDeviceLock();
    return claim.allowed;
  }

  const { data, error } = await supabase.rpc('verify_device_session', {
    p_device_id: deviceId,
    p_session_token: token,
  });
  if (error) return true;
  if (data === true) return true;

  // Token mismatch could happen from an old stale token on the SAME device -> verify via claim
  // (claim_device_session STILL strictly rejects any DIFFERENT device_id!)
  clearStoredSessionToken();
  const reClaim = await claimSingleDeviceLock();
  return reClaim.allowed;
}

/**
 * Releases the single-device lock when the user logs out cleanly so they can sign in elsewhere.
 */
export async function releaseSingleDeviceLock(): Promise<void> {
  const deviceId = getOrCreateDeviceId();
  clearStoredSessionToken();
  if (!isSupabaseConfigured || !supabase) return;
  await supabase.rpc('release_device_session', { p_device_id: deviceId }).then(() => {});
}

/**
 * Admin-only: Reset a student's device lock in case they lost their phone.
 * Uses isolated `adminSupabase` client so Admin JWT is always sent.
 */
export async function adminResetUserDeviceLock(
  targetUserId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !adminSupabase) return { ok: false, error: 'Admin DB not configured' };
  const { error } = await adminSupabase.rpc('admin_reset_device_lock', {
    p_target_user_id: targetUserId,
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}
