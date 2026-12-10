-- ============================================================================
-- Dawam (দাওয়াম) — Migration 005: Same-Network Multi-Device + Cross-Network Lock
-- Allows multiple devices on the SAME Wi-Fi / network (same public IP) to log in
-- simultaneously, while blocking simultaneous logins from a DIFFERENT network.
-- Run once in Supabase SQL Editor. Safe to re-run (idempotent).
-- ============================================================================

-- 1. Add active_network_ip column to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS active_network_ip TEXT;

-- 2. Helper: Extract caller's real public network IP from Supabase/Cloudflare headers
CREATE OR REPLACE FUNCTION public.get_client_network_ip()
RETURNS TEXT AS $$
DECLARE
  v_headers JSONB;
  v_ip TEXT;
BEGIN
  BEGIN
    v_headers := current_setting('request.headers', true)::jsonb;
  EXCEPTION WHEN OTHERS THEN
    RETURN NULL;
  END;

  IF v_headers IS NULL THEN
    RETURN NULL;
  END IF;

  v_ip := NULLIF(TRIM(COALESCE(
    v_headers->>'cf-connecting-ip',
    SPLIT_PART(COALESCE(v_headers->>'x-forwarded-for', ''), ',', 1),
    v_headers->>'x-real-ip',
    ''
  )), '');

  RETURN v_ip;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

-- 3. RPC: Claim session (allows same device OR same network; blocks different network)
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
  v_existing_ip TEXT;
  v_existing_at TIMESTAMPTZ;
  v_current_ip TEXT := public.get_client_network_ip();
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'not_authenticated');
  END IF;

  SELECT active_device_id, active_device_label, active_network_ip, last_login_at
    INTO v_existing_device, v_existing_label, v_existing_ip, v_existing_at
  FROM public.profiles
  WHERE id = v_uid
  FOR UPDATE;

  -- Same network (same public IP) -> ALLOW additional device without kicking out the first!
  IF v_existing_device IS NOT NULL
     AND v_existing_device <> p_device_id
     AND v_current_ip IS NOT NULL
     AND v_existing_ip IS NOT NULL
     AND v_existing_ip = v_current_ip THEN
    UPDATE public.profiles
    SET last_login_at = NOW()
    WHERE id = v_uid;
    RETURN jsonb_build_object('allowed', true, 'same_network', true);
  END IF;

  -- Different device AND different network -> BLOCK login!
  IF v_existing_device IS NOT NULL AND v_existing_device <> p_device_id THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'reason', 'different_network',
      'locked_device', COALESCE(v_existing_label, 'Another Network'),
      'locked_at', v_existing_at
    );
  END IF;

  -- Unlocked OR same device re-claiming -> save device + current network IP
  UPDATE public.profiles
  SET
    active_device_id = p_device_id,
    active_session_token = p_session_token,
    active_device_label = p_device_label,
    active_network_ip = COALESCE(v_current_ip, active_network_ip),
    last_login_at = NOW()
  WHERE id = v_uid;

  RETURN jsonb_build_object('allowed', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 4. RPC: Verify session (valid if unlocked, same device+token, OR same network IP)
CREATE OR REPLACE FUNCTION public.verify_device_session(
  p_device_id TEXT,
  p_session_token TEXT
)
RETURNS BOOLEAN AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_dev TEXT;
  v_tok TEXT;
  v_ip TEXT;
  v_current_ip TEXT := public.get_client_network_ip();
BEGIN
  IF v_uid IS NULL THEN
    RETURN FALSE;
  END IF;

  SELECT active_device_id, active_session_token, active_network_ip
    INTO v_dev, v_tok, v_ip
  FROM public.profiles
  WHERE id = v_uid;

  IF v_dev IS NULL THEN
    RETURN TRUE;
  END IF;

  -- Valid if same network (e.g. phone + laptop on same Wi-Fi)
  IF v_current_ip IS NOT NULL AND v_ip IS NOT NULL AND v_ip = v_current_ip THEN
    RETURN TRUE;
  END IF;

  -- Valid if same device & matching token
  RETURN (v_dev = p_device_id AND (v_tok IS NULL OR v_tok = p_session_token));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 5. RPC: Release session on clean Logout (clears device + network lock)
CREATE OR REPLACE FUNCTION public.release_device_session(p_device_id TEXT)
RETURNS VOID AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_current_ip TEXT := public.get_client_network_ip();
BEGIN
  IF v_uid IS NULL THEN
    RETURN;
  END IF;

  UPDATE public.profiles
  SET
    active_device_id = NULL,
    active_session_token = NULL,
    active_device_label = NULL,
    active_network_ip = NULL
  WHERE id = v_uid
    AND (
      active_device_id = p_device_id
      OR active_device_id IS NULL
      OR (v_current_ip IS NOT NULL AND active_network_ip = v_current_ip)
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 6. RPC: Admin reset clears both device and network IP lock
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
    active_device_label = NULL,
    active_network_ip = NULL
  WHERE id = p_target_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.claim_device_session(TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_device_session(TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.release_device_session(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_reset_device_lock(UUID) TO authenticated;
