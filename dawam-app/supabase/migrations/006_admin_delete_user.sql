-- ============================================================================
-- Dawam (দাওয়াম) — Migration 006: Admin Permanent User Deletion
-- Allows Owner Admin to permanently delete a student account from auth.users
-- (cascading cleanly to profiles, tasks, subjects, salah_logs, focus_sessions,
-- and payment_requests). Protects admin accounts from accidental deletion.
-- Run once in Supabase SQL Editor. Safe to re-run (idempotent).
-- ============================================================================

CREATE OR REPLACE FUNCTION public.admin_delete_user(p_target_user_id UUID)
RETURNS VOID AS $$
DECLARE
  v_target_role TEXT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Permission denied: admin only';
  END IF;

  IF p_target_user_id = auth.uid() THEN
    RAISE EXCEPTION 'আপনি নিজের Admin অ্যাকাউন্ট ডিলিট করতে পারবেন না।';
  END IF;

  SELECT role::TEXT INTO v_target_role
  FROM public.profiles
  WHERE id = p_target_user_id;

  IF v_target_role = 'admin' THEN
    RAISE EXCEPTION 'অন্য Admin অ্যাকাউন্ট ডিলিট করা যাবে না।';
  END IF;

  -- Nullify reviewed_by references if any, then delete from auth.users (cascades all user data)
  UPDATE public.payment_requests
  SET reviewed_by = NULL
  WHERE reviewed_by = p_target_user_id;

  DELETE FROM auth.users
  WHERE id = p_target_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth;

GRANT EXECUTE ON FUNCTION public.admin_delete_user(UUID) TO authenticated;
