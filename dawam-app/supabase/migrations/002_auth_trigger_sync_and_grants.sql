-- ============================================================================
-- Dawam (দাওয়াম) — Migration 002: Auto-Profile Auth Trigger, Security Guard,
-- Sync Tables (Tasks/Salah/Focus/Muhasabah), and Safe Role Grants
-- Run this once in Supabase SQL Editor. Safe to re-run (idempotent).
-- ============================================================================

-- 1. Automatically create a `profiles` row whenever a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role, plan_tier)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1), 'Student'),
    'student',
    'free'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Security Trigger: Prevent students from self-upgrading `role` or `plan_tier`
--    even via raw REST API calls. Only `admin` or `service_role` can mutate them.
CREATE OR REPLACE FUNCTION public.protect_profile_role_and_plan()
RETURNS TRIGGER AS $$
BEGIN
  IF (NEW.role IS DISTINCT FROM OLD.role OR NEW.plan_tier IS DISTINCT FROM OLD.plan_tier) THEN
    IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Permission denied: cannot modify role or subscription plan directly.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_protect_profile_role_plan ON public.profiles;
CREATE TRIGGER trg_protect_profile_role_plan
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_role_and_plan();

-- 3. Additional Core Productivity & Ibadah Sync Tables
CREATE TABLE IF NOT EXISTS public.tasks (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT 'General',
  color TEXT NOT NULL DEFAULT '#0B6B53',
  salah_block TEXT NOT NULL DEFAULT 'dhuhr_asr',
  duration_minutes INT NOT NULL DEFAULT 30,
  priority TEXT NOT NULL DEFAULT 'medium',
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.salah_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  log_date DATE NOT NULL DEFAULT CURRENT_DATE,
  prayer_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, log_date, prayer_name)
);

CREATE TABLE IF NOT EXISTS public.focus_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  log_date DATE NOT NULL DEFAULT CURRENT_DATE,
  focus_minutes INT NOT NULL DEFAULT 0,
  sessions_count INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, log_date)
);

-- Performance Indexes for 100k+ Users
CREATE INDEX IF NOT EXISTS idx_tasks_user_updated ON public.tasks(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_salah_user_date ON public.salah_logs(user_id, log_date DESC);
CREATE INDEX IF NOT EXISTS idx_focus_user_date ON public.focus_sessions(user_id, log_date DESC);
CREATE INDEX IF NOT EXISTS idx_payments_status_created ON public.payment_requests(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_profiles_created ON public.profiles(created_at DESC);

-- Enable RLS on new tables
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salah_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.focus_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own tasks" ON public.tasks;
CREATE POLICY "Users manage own tasks" ON public.tasks
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own salah_logs" ON public.salah_logs;
CREATE POLICY "Users manage own salah_logs" ON public.salah_logs
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own focus_sessions" ON public.focus_sessions;
CREATE POLICY "Users manage own focus_sessions" ON public.focus_sessions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 4. Grant Required Schema & Table Privileges (RLS still strictly enforces row ownership!)
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Public read-only tables (RLS restricts to active rows only)
GRANT SELECT ON public.app_announcements TO anon, authenticated;
GRANT SELECT ON public.dhikr_bank TO anon, authenticated;

-- Authenticated user & admin tables (RLS strictly restricts rows to auth.uid() or is_admin())
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.profiles,
  public.subjects,
  public.syllabus_chapters,
  public.study_materials,
  public.payment_requests,
  public.app_announcements,
  public.dhikr_bank,
  public.tasks,
  public.salah_logs,
  public.focus_sessions
TO authenticated;

-- 5. Create private storage bucket for Pro study PDFs & syllabus photos (if missing)
INSERT INTO storage.buckets (id, name, public)
VALUES ('study-materials', 'study-materials', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Users manage own study files" ON storage.objects;
CREATE POLICY "Users manage own study files" ON storage.objects
  FOR ALL
  USING (bucket_id = 'study-materials' AND auth.uid()::text = (storage.foldername(name))[1])
  WITH CHECK (bucket_id = 'study-materials' AND auth.uid()::text = (storage.foldername(name))[1]);
