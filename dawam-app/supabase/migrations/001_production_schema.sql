-- ============================================================================
-- Dawam (দাওয়াম) — Production SaaS PostgreSQL Schema (Supabase)
-- Includes: Profiles & Roles (student/admin), Study Materials (PDF/Images/Notes),
-- Payment Verification (bKash/Nagad TrxID), Waqf Requests, Announcements, CMS
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Custom Enums
CREATE TYPE user_role_enum AS ENUM ('student', 'admin');
CREATE TYPE material_type_enum AS ENUM ('pdf', 'image', 'syllabus_photo', 'note');
CREATE TYPE plan_tier_enum AS ENUM ('free', 'pro_monthly', 'pro_yearly', 'waqf_grant');
CREATE TYPE payment_status_enum AS ENUM ('pending', 'approved', 'rejected');

-- Auto-update timestamp trigger
CREATE OR REPLACE FUNCTION handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. User Profiles
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT NOT NULL DEFAULT 'Student',
  institution TEXT DEFAULT '',
  department TEXT DEFAULT '',
  semester_or_class TEXT DEFAULT '',
  role user_role_enum NOT NULL DEFAULT 'student',
  plan_tier plan_tier_enum NOT NULL DEFAULT 'free',
  city TEXT NOT NULL DEFAULT 'Dhaka',
  latitude DOUBLE PRECISION NOT NULL DEFAULT 23.8103,
  longitude DOUBLE PRECISION NOT NULL DEFAULT 90.4125,
  calculation_method TEXT NOT NULL DEFAULT 'Karachi',
  madhab TEXT NOT NULL DEFAULT 'Hanafi',
  hijri_offset SMALLINT NOT NULL DEFAULT 0,
  wrap_up_minutes INT NOT NULL DEFAULT 15,
  daily_goal_minutes INT NOT NULL DEFAULT 180,
  excused_mode BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Helper: Check if current user is an Owner/Admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- 2. Subjects & Syllabus
CREATE TABLE subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color_hex TEXT NOT NULL DEFAULT '#0B6B53',
  exam_title TEXT,
  exam_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE syllabus_chapters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Study Materials (PDFs, Lecture Sheets, Syllabus Photos, Rich Notes)
CREATE TABLE study_materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES subjects(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  material_type material_type_enum NOT NULL,
  storage_path TEXT,                 -- Supabase Storage object path (study-materials bucket)
  mime_type TEXT,
  file_size_bytes BIGINT DEFAULT 0,
  note_content TEXT,                 -- Used when material_type = 'note'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- 4. Payment & Waqf Scholarship Requests (Reviewed in Admin Panel)
CREATE TABLE payment_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  request_type TEXT NOT NULL CHECK (request_type IN ('bkash', 'nagad', 'waqf')),
  plan_requested plan_tier_enum NOT NULL DEFAULT 'pro_monthly',
  amount_bdt NUMERIC(10, 2) DEFAULT 0,
  sender_phone TEXT,
  transaction_id TEXT,
  waqf_reason TEXT,
  status payment_status_enum NOT NULL DEFAULT 'pending',
  reviewed_by UUID REFERENCES profiles(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Global App Announcements & APK Release Config (Managed by Admin)
CREATE TABLE app_announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  apk_version TEXT DEFAULT '2.0.0',
  apk_download_url TEXT,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Admin-Managed Dhikr & Dua Bank (Bangla Pronunciation + Meaning)
CREATE TABLE dhikr_bank (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL DEFAULT 'general',
  title_en TEXT NOT NULL,
  title_bn TEXT NOT NULL,
  arabic TEXT NOT NULL,
  bangla_pronunciation TEXT NOT NULL,
  bangla_meaning TEXT NOT NULL,
  english_meaning TEXT,
  reference TEXT,
  recommended_count INT NOT NULL DEFAULT 3,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security (RLS)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE syllabus_chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE dhikr_bank ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
CREATE POLICY "Users read own profile or admin reads all" ON profiles
  FOR SELECT USING (auth.uid() = id OR is_admin());
CREATE POLICY "Users update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "Admins update any profile" ON profiles
  FOR UPDATE USING (is_admin());

-- Subjects, Chapters & Study Materials Policies
CREATE POLICY "Users manage own subjects" ON subjects
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own chapters" ON syllabus_chapters
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own study materials" ON study_materials
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Payment & Waqf Policies
CREATE POLICY "Users create & read own payment requests" ON payment_requests
  FOR SELECT USING (auth.uid() = user_id OR is_admin());
CREATE POLICY "Users submit payment requests" ON payment_requests
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins review payment requests" ON payment_requests
  FOR UPDATE USING (is_admin());

-- Announcements & Dhikr CMS Policies
CREATE POLICY "Anyone reads active announcements" ON app_announcements
  FOR SELECT USING (is_active = TRUE OR is_admin());
CREATE POLICY "Admins manage announcements" ON app_announcements
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "Anyone reads active dhikr" ON dhikr_bank
  FOR SELECT USING (is_active = TRUE OR is_admin());
CREATE POLICY "Admins manage dhikr bank" ON dhikr_bank
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());

-- Storage Bucket Setup (Run in Supabase Dashboard / CLI)
-- INSERT INTO storage.buckets (id, name, public) VALUES ('study-materials', 'study-materials', false);
