-- ============================================================================
-- MoneyMate User Database & Login Monitor Setup (Supabase SQL Editor)
-- Run this ONCE in Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. Ensure user_profiles has login tracking columns
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'My Account',
  email TEXT NOT NULL,
  profile_image TEXT,
  currency TEXT NOT NULL DEFAULT 'LKR',
  language TEXT NOT NULL DEFAULT 'en',
  theme TEXT NOT NULL DEFAULT 'light',
  auth_provider TEXT NOT NULL DEFAULT 'email',
  last_login_at TIMESTAMPTZ DEFAULT NOW(),
  login_count INTEGER NOT NULL DEFAULT 1,
  device_platform TEXT,
  app_version TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS auth_provider TEXT NOT NULL DEFAULT 'email';
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS login_count INTEGER NOT NULL DEFAULT 1;
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS device_platform TEXT;
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS app_version TEXT;

-- 2. Create user_login_logs table (tracks every login event across phones & PC)
CREATE TABLE IF NOT EXISTS public.user_login_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  name TEXT,
  avatar_url TEXT,
  auth_provider TEXT NOT NULL DEFAULT 'google',
  device_platform TEXT,
  user_agent TEXT,
  app_version TEXT,
  logged_in_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_login_logs_user ON public.user_login_logs(user_id, logged_in_at DESC);
CREATE INDEX IF NOT EXISTS idx_login_logs_time ON public.user_login_logs(logged_in_at DESC);

-- 3. Create admin_users allowlist table
CREATE TABLE IF NOT EXISTS public.admin_users (
  email TEXT PRIMARY KEY,
  role TEXT NOT NULL DEFAULT 'owner',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- >>> OWNER ADMIN EMAIL (ONLY THIS ACCOUNT CAN VIEW ALL USERS) <<<
INSERT INTO public.admin_users (email, role)
VALUES ('idimadushanka1118@gmail.com', 'owner')
ON CONFLICT (email) DO NOTHING;

-- 4. Helper function so RLS allows ONLY the approved owner admin to view all users & login logs
CREATE OR REPLACE FUNCTION public.is_moneymate_admin()
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
STABLE
AS $$
  SELECT LOWER(COALESCE(auth.jwt() ->> 'email', '')) = 'idimadushanka1118@gmail.com'
     AND EXISTS (
       SELECT 1 FROM public.admin_users
       WHERE LOWER(email) = 'idimadushanka1118@gmail.com'
     );
$$;

-- 5. Enable Row Level Security & Policies
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_login_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own profile" ON public.user_profiles;
CREATE POLICY "Users manage own profile" ON public.user_profiles
  FOR ALL USING (auth.uid() = id OR public.is_moneymate_admin())
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users insert own login logs" ON public.user_login_logs;
CREATE POLICY "Users insert own login logs" ON public.user_login_logs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users or admins read login logs" ON public.user_login_logs;
CREATE POLICY "Users or admins read login logs" ON public.user_login_logs
  FOR SELECT USING (auth.uid() = user_id OR public.is_moneymate_admin());

DROP POLICY IF EXISTS "Admins read admin_users" ON public.admin_users;
CREATE POLICY "Admins read admin_users" ON public.admin_users
  FOR SELECT USING (LOWER(email) = LOWER(COALESCE(auth.jwt() ->> 'email', '')));

-- 6. Automatic Trigger: Whenever a new user signs up via Google or Email, mirror into user_profiles
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_profiles (
    id,
    name,
    email,
    profile_image,
    auth_provider,
    last_login_at,
    login_count,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', SPLIT_PART(NEW.email, '@', 1), 'User'),
    COALESCE(NEW.email, ''),
    NEW.raw_user_meta_data ->> 'avatar_url',
    COALESCE(NEW.raw_app_meta_data ->> 'provider', 'email'),
    COALESCE(NEW.last_sign_in_at, NEW.created_at, NOW()),
    1,
    COALESCE(NEW.created_at, NOW()),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    profile_image = COALESCE(EXCLUDED.profile_image, public.user_profiles.profile_image),
    auth_provider = COALESCE(EXCLUDED.auth_provider, public.user_profiles.auth_provider),
    last_login_at = COALESCE(NEW.last_sign_in_at, NOW()),
    updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT OR UPDATE OF last_sign_in_at ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- 7. Backfill ALL existing Auth users right now so they appear immediately in detabasss/index.html
INSERT INTO public.user_profiles (
  id,
  name,
  email,
  profile_image,
  auth_provider,
  last_login_at,
  login_count,
  created_at,
  updated_at
)
SELECT
  u.id,
  COALESCE(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', SPLIT_PART(u.email, '@', 1), 'User'),
  COALESCE(u.email, ''),
  u.raw_user_meta_data ->> 'avatar_url',
  COALESCE(u.raw_app_meta_data ->> 'provider', 'email'),
  COALESCE(u.last_sign_in_at, u.created_at, NOW()),
  1,
  COALESCE(u.created_at, NOW()),
  NOW()
FROM auth.users u
ON CONFLICT (id) DO UPDATE SET
  email = EXCLUDED.email,
  profile_image = COALESCE(EXCLUDED.profile_image, public.user_profiles.profile_image),
  auth_provider = COALESCE(EXCLUDED.auth_provider, public.user_profiles.auth_provider),
  last_login_at = COALESCE(EXCLUDED.last_login_at, public.user_profiles.last_login_at);
