-- ============================================================================
-- Dawam (দাওয়াম) — Migration 003: Single-Device / Single-Session Lock
-- Prevents account sharing across multiple phones/browsers simultaneously.
-- Run once in Supabase SQL Editor. Safe to re-run (idempotent).
-- ============================================================================

-- 1. Add active device lock columns to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS active_device_id TEXT,
  ADD COLUMN IF NOT EXISTS active_session_token TEXT,
  ADD COLUMN IF NOT EXISTS active_device_label TEXT,
  ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;

-- 2. RPC: Claim single-device lock on login
--    - If no device is locked OR same device is re-logging in -> ALLOW & refresh token
--    - If a DIFFERENT device holds the lock -> BLOCK login & return locked device info
CREATE OR REPLACE FUNCTION public.claim_device_session(
  p_device_id TEXT,
  p_device_label TEXT,
  p_session_token TEXT
)
RETURNS JSONB AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_existing_device TEXT;
  v_existing_label TEXT;
  v_existing_at TIMESTAMPTZ;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'not_authenticated');
  END IF;

  SELECT active_device_id, active_device_label, last_login_at
    INTO v_existing_device, v_existing_label, v_existing_at
  FROM public.profiles
  WHERE id = v_uid
  FOR UPDATE;

  IF v_existing_device IS NOT NULL AND v_existing_device <> p_device_id THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'reason', 'device_locked',
      'locked_device', COALESCE(v_existing_label, 'Another Device'),
      'locked_at', v_existing_at
    );
  END IF;

  UPDATE public.profiles
  SET
    active_device_id = p_device_id,
    active_session_token = p_session_token,
    active_device_label = p_device_label,
    last_login_at = NOW()
  WHERE id = v_uid;

  RETURN jsonb_build_object('allowed', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 3. RPC: Verify current device still holds the active session token
CREATE OR REPLACE FUNCTION public.verify_device_session(
  p_device_id TEXT,
  p_session_token TEXT
)
RETURNS BOOLEAN AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_dev TEXT;
  v_tok TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RETURN FALSE;
  END IF;

  SELECT active_device_id, active_session_token
    INTO v_dev, v_tok
  FROM public.profiles
  WHERE id = v_uid;

  -- Valid if unlocked (first run) or matches current device & token
  IF v_dev IS NULL THEN
    RETURN TRUE;
  END IF;

  RETURN (v_dev = p_device_id AND (v_tok IS NULL OR v_tok = p_session_token));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 4. RPC: Release device lock on clean Logout
CREATE OR REPLACE FUNCTION public.release_device_session(p_device_id TEXT)
RETURNS VOID AS $$
DECLARE
  v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RETURN;
  END IF;

  UPDATE public.profiles
  SET
    active_device_id = NULL,
    active_session_token = NULL,
    active_device_label = NULL
  WHERE id = v_uid AND (active_device_id = p_device_id OR active_device_id IS NULL);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 5. RPC: Owner Admin resets a student's lost-phone device lock
CREATE OR REPLACE FUNCTION public.admin_reset_device_lock(p_target_user_id UUID)
RETURNS VOID AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Permission denied: admin only';
  END IF;

  UPDATE public.profiles
  SET
    active_device_id = NULL,
    active_session_token = NULL,
    active_device_label = NULL
  WHERE id = p_target_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Grant execute permissions on RPCs to authenticated users
GRANT EXECUTE ON FUNCTION public.claim_device_session(TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_device_session(TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.release_device_session(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_reset_device_lock(UUID) TO authenticated;
