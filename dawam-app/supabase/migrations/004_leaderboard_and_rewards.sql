-- ============================================================================
-- Dawam (দাওয়াম) — Migration 004: Live Daily Leaderboard & Barakah Rewards Sync
-- Adds XP, Streak Freeze, Unlockable Scenery, and Privacy-Safe Daily Leaderboard RPC.
-- Run once in Supabase SQL Editor. Safe to re-run (idempotent).
-- ============================================================================

-- 1. Add Rewards & Leaderboard Privacy columns to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS barakah_xp INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS streak_freezes INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS unlocked_sceneries TEXT[] NOT NULL DEFAULT ARRAY['default']::TEXT[],
  ADD COLUMN IF NOT EXISTS active_scenery TEXT NOT NULL DEFAULT 'default',
  ADD COLUMN IF NOT EXISTS leaderboard_visible BOOLEAN NOT NULL DEFAULT TRUE;

-- 2. Privacy-Safe Daily Leaderboard RPC (5-Waqt Salah + Daily Study Hours)
--    Returns ONLY display name, institution, today's prayer count (0..5),
--    today's focus minutes, and Barakah XP — NEVER exposes emails, phones, or tasks!
CREATE OR REPLACE FUNCTION public.get_daily_leaderboard(p_date DATE DEFAULT CURRENT_DATE)
RETURNS TABLE (
  user_id UUID,
  display_name TEXT,
  institution TEXT,
  prayers_today INT,
  focus_minutes_today INT,
  barakah_xp INT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id AS user_id,
    COALESCE(NULLIF(TRIM(p.full_name), ''), 'Dawam Student') AS display_name,
    COALESCE(p.institution, '') AS institution,
    COALESCE((
      SELECT COUNT(*)::INT
      FROM public.salah_logs sl
      WHERE sl.user_id = p.id
        AND sl.log_date = p_date
        AND sl.status IN ('jamaat', 'alone', 'excused')
    ), 0) AS prayers_today,
    COALESCE((
      SELECT fs.focus_minutes::INT
      FROM public.focus_sessions fs
      WHERE fs.user_id = p.id
        AND fs.log_date = p_date
      LIMIT 1
    ), 0) AS focus_minutes_today,
    COALESCE(p.barakah_xp, 0)::INT AS barakah_xp
  FROM public.profiles p
  WHERE p.leaderboard_visible = TRUE
  ORDER BY
    prayers_today DESC,
    focus_minutes_today DESC,
    barakah_xp DESC,
    p.created_at ASC
  LIMIT 50;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.get_daily_leaderboard(DATE) TO anon, authenticated;
