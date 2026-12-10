# Dawam — Database & Backend Schema

**Version:** 2.0 (SaaS & Cross-Platform Edition)\
**Local DB (Android APK / iOS):** Expo SQLite (via Drizzle ORM)\
**Local DB (Web App / PWA):** IndexedDB (via Dexie.js)\
**Cloud Backend:** Supabase (PostgreSQL + Auth + Row Level Security + Edge Functions)

---

## 1. Entity Relationship Overview

* `profiles` (1) ──► (1) `subscriptions`
* `profiles` (1) ──► (N) `subjects`, `tasks`, `focus_sessions`, `salah_logs`, `quran_logs`, `adhkar_logs`, `muhasabah_entries`, `class_schedules`, `exams`, `referrals`
* `subjects` (1) ──► (N) `tasks`, `focus_sessions`, `class_schedules`, `exams`, `syllabus_chapters`
* `tasks` (1) ──► (N) `focus_sessions`

---

## 2. Supabase (PostgreSQL) Complete DDL Schema

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Custom Enums
CREATE TYPE salah_block_enum AS ENUM (
  'fajr_dhuhr',
  'dhuhr_asr',
  'asr_maghrib',
  'maghrib_isha',
  'after_isha',
  'suhoor_fajr',   -- Used in Ramadan / Tahajjud Mode
  'anytime'
);

CREATE TYPE prayer_name_enum AS ENUM ('fajr', 'dhuhr', 'asr', 'maghrib', 'isha');
CREATE TYPE prayer_status_enum AS ENUM ('pending', 'jamaat', 'alone', 'qaza', 'missed', 'excused');
CREATE TYPE adhkar_period_enum AS ENUM ('morning', 'evening', 'sleep');

CREATE TYPE plan_tier_enum AS ENUM ('free', 'pro_monthly', 'pro_yearly', 'pro_lifetime', 'waqf_grant');
CREATE TYPE subscription_status_enum AS ENUM ('active', 'trialing', 'past_due', 'canceled', 'expired');
CREATE TYPE payment_provider_enum AS ENUM ('sslcommerz', 'bkash', 'lemonsqueezy', 'stripe', 'revenuecat', 'waqf', 'referral');

-- Auto-update `updated_at` trigger function
CREATE OR REPLACE FUNCTION handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. User Profiles & Prayer Preferences
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  city TEXT DEFAULT 'Dhaka',
  timezone TEXT NOT NULL DEFAULT 'Asia/Dhaka',
  latitude DOUBLE PRECISION NOT NULL DEFAULT 23.8103,
  longitude DOUBLE PRECISION NOT NULL DEFAULT 90.4125,
  calculation_method TEXT NOT NULL DEFAULT 'Karachi',
  madhab TEXT NOT NULL DEFAULT 'Hanafi',
  hijri_offset SMALLINT NOT NULL DEFAULT 0 CHECK (hijri_offset BETWEEN -2 AND 2),
  wrap_up_alert_minutes INT NOT NULL DEFAULT 15,
  daily_study_goal_minutes INT NOT NULL DEFAULT 180,
  locale TEXT NOT NULL DEFAULT 'en',              -- 'en' | 'bn' | 'ar'
  theme_mode TEXT NOT NULL DEFAULT 'system',      -- 'light' | 'dark' | 'system'
  excused_mode_active BOOLEAN NOT NULL DEFAULT FALSE, -- Udhur / streak-safe mode
  ramadan_mode_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  referral_code TEXT UNIQUE,
  referred_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. SaaS Subscriptions & Entitlements (Managed ONLY by Edge Functions / Webhooks)
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  plan_tier plan_tier_enum NOT NULL DEFAULT 'free',
  status subscription_status_enum NOT NULL DEFAULT 'active',
  provider payment_provider_enum,
  provider_customer_id TEXT,
  provider_subscription_id TEXT,
  currency TEXT DEFAULT 'BDT',                    -- 'BDT' | 'USD'
  amount_paid NUMERIC(10, 2) DEFAULT 0,
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Referrals Tracking
CREATE TABLE referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  referred_user_id UUID NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  is_qualified BOOLEAN NOT NULL DEFAULT FALSE,    -- True after referred user completes onboarding + 3 days active
  reward_granted BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Study Subjects / Categories
CREATE TABLE subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color_hex TEXT NOT NULL DEFAULT '#0F766E',
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- 5. Syllabus Chapters (Pro / Academic Planner)
CREATE TABLE syllabus_chapters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- 6. Exam Countdowns
CREATE TABLE exams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES subjects(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  exam_date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- 7. Weekly Class Routine / Timetable
CREATE TABLE class_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES subjects(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6), -- 0=Sun..6=Sat
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  location TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- 8. Salah-Blocked Study Tasks
CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES subjects(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  notes TEXT,
  scheduled_date DATE NOT NULL DEFAULT CURRENT_DATE,
  salah_block salah_block_enum NOT NULL DEFAULT 'anytime',
  estimated_pomodoros INT NOT NULL DEFAULT 1,
  completed_pomodoros INT NOT NULL DEFAULT 0,
  priority SMALLINT NOT NULL DEFAULT 2, -- 1: High, 2: Medium, 3: Low
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- 9. Barakah Pomodoro Focus Sessions
CREATE TABLE focus_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  task_id UUID REFERENCES tasks(id) ON DELETE SET NULL,
  subject_id UUID REFERENCES subjects(id) ON DELETE SET NULL,
  platform TEXT NOT NULL DEFAULT 'android',       -- 'android' | 'ios' | 'web'
  planned_minutes INT NOT NULL,
  actual_minutes INT NOT NULL,
  dhikr_completed BOOLEAN NOT NULL DEFAULT FALSE,
  started_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- 10. Daily 5-Waqt Salah Logs
CREATE TABLE salah_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  log_date DATE NOT NULL DEFAULT CURRENT_DATE,
  prayer_name prayer_name_enum NOT NULL,
  status prayer_status_enum NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  UNIQUE (user_id, log_date, prayer_name)
);

-- 11. Daily Quran Tilawat Logs
CREATE TABLE quran_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  log_date DATE NOT NULL DEFAULT CURRENT_DATE,
  surah_number SMALLINT NOT NULL CHECK (surah_number BETWEEN 1 AND 114),
  ayah_from INT NOT NULL,
  ayah_to INT NOT NULL,
  pages_read NUMERIC(4,1) DEFAULT 0,
  duration_minutes INT DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- 12. Morning / Evening / Sleep Adhkar Logs
CREATE TABLE adhkar_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  log_date DATE NOT NULL DEFAULT CURRENT_DATE,
  period adhkar_period_enum NOT NULL,
  completed_items INT NOT NULL DEFAULT 0,
  total_items INT NOT NULL DEFAULT 5,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  UNIQUE (user_id, log_date, period)
);

-- 13. Nightly Muhasabah (Self-Reflection Journal)
CREATE TABLE muhasabah_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  log_date DATE NOT NULL DEFAULT CURRENT_DATE,
  study_rating SMALLINT CHECK (study_rating BETWEEN 1 AND 5),
  ibadah_rating SMALLINT CHECK (ibadah_rating BETWEEN 1 AND 5),
  reflection_note TEXT,
  tomorrow_top_priority TEXT,
  ai_insight TEXT,                                -- Optional Pro AI Barakah Coach note
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  UNIQUE (user_id, log_date)
);

-- Attach `updated_at` triggers to all tables
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
CREATE TRIGGER trg_subscriptions_updated BEFORE UPDATE ON subscriptions FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
CREATE TRIGGER trg_subjects_updated BEFORE UPDATE ON subjects FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
CREATE TRIGGER trg_syllabus_updated BEFORE UPDATE ON syllabus_chapters FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
CREATE TRIGGER trg_exams_updated BEFORE UPDATE ON exams FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
CREATE TRIGGER trg_schedules_updated BEFORE UPDATE ON class_schedules FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
CREATE TRIGGER trg_tasks_updated BEFORE UPDATE ON tasks FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
CREATE TRIGGER trg_focus_updated BEFORE UPDATE ON focus_sessions FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
CREATE TRIGGER trg_salah_updated BEFORE UPDATE ON salah_logs FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
CREATE TRIGGER trg_quran_updated BEFORE UPDATE ON quran_logs FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
CREATE TRIGGER trg_adhkar_updated BEFORE UPDATE ON adhkar_logs FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
CREATE TRIGGER trg_muhasabah_updated BEFORE UPDATE ON muhasabah_entries FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- Performance & Delta-Sync Indexes
CREATE INDEX idx_tasks_user_date ON tasks(user_id, scheduled_date) WHERE deleted_at IS NULL;
CREATE INDEX idx_tasks_sync ON tasks(user_id, updated_at);
CREATE INDEX idx_focus_user_started ON focus_sessions(user_id, started_at) WHERE deleted_at IS NULL;
CREATE INDEX idx_focus_sync ON focus_sessions(user_id, updated_at);
CREATE INDEX idx_salah_user_date ON salah_logs(user_id, log_date) WHERE deleted_at IS NULL;
CREATE INDEX idx_salah_sync ON salah_logs(user_id, updated_at);
CREATE INDEX idx_muhasabah_user_date ON muhasabah_entries(user_id, log_date) WHERE deleted_at IS NULL;
CREATE INDEX idx_exams_user_date ON exams(user_id, exam_date) WHERE deleted_at IS NULL;
```

---

## 3. Supabase Row Level Security (RLS) Policies

Enable RLS on all tables. Note that `subscriptions` is **READ-ONLY** for authenticated users—only Supabase Edge Functions (using `service_role` key after verifying payment webhooks) can insert or update billing status.

```sql
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE syllabus_chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE focus_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE salah_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE quran_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE adhkar_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE muhasabah_entries ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "Users manage own profile" ON profiles
  FOR ALL USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Subscriptions (Read-only for user; mutations restricted to service_role Edge Functions)
CREATE POLICY "Users read own subscription" ON subscriptions
  FOR SELECT USING (auth.uid() = user_id);

-- Referrals (Read-only for referrer)
CREATE POLICY "Users read own referrals" ON referrals
  FOR SELECT USING (auth.uid() = referrer_id OR auth.uid() = referred_user_id);

-- User-owned productivity & ibadah tables
CREATE POLICY "Users manage own subjects" ON subjects
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own syllabus" ON syllabus_chapters
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own exams" ON exams
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own class schedules" ON class_schedules
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own tasks" ON tasks
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own focus sessions" ON focus_sessions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own salah logs" ON salah_logs
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own quran logs" ON quran_logs
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own adhkar logs" ON adhkar_logs
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own muhasabah" ON muhasabah_entries
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
```

---

## 4. Cross-Platform Local Storage & Sync Notes (Android SQLite + Web IndexedDB)

When implementing these tables locally in **Expo SQLite (Drizzle ORM)** on Android/iOS and **Dexie.js (IndexedDB)** on Web:

1. Store `UUID`s and `ISO-8601` UTC timestamps as `TEXT` / `string`.
2. Add a `sync_status TEXT NOT NULL DEFAULT 'pending'` column (`'pending' | 'synced'`) to every syncable table.
3. Maintain a tiny local `sync_meta` key-value table storing `last_synced_at` per entity so **Pull Sync** only fetches deltas (`WHERE updated_at > last_synced_at`) instead of downloading the entire database.
4. **Guest-to-Account Migration:** In Guest Mode, set `user_id = 'local_guest'`. When the user signs into Supabase on either APK or Web, replace `'local_guest'` with `auth.uid()`, mark rows `'pending'`, run Push Sync, then run Pull Sync to merge any existing cloud data from their other devices.
