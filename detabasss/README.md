# MoneyMate User Database & Login Monitor (`detabasss`)

This standalone folder gives you an instant dashboard to view everyone who signs up or logs in to MoneyMate (via Google Sign-In or Email/Password), their device/platform (`Android APK`, `iOS Safari`, `Windows Web`, etc.), last login timestamp, and login activity feed.

## Quick Setup (1-Time in Supabase)

1. Open your Supabase project (`https://supabase.com/dashboard`) → **SQL Editor → New Query**.
2. Copy the contents of `detabasss/database-setup.sql` (already configured for `idimadushanka1118@gmail.com`) and click **Run**.
   - This creates `user_login_logs`, locks admin reads strictly to `idimadushanka1118@gmail.com`, sets up automatic triggers on `auth.users`, and backfills all existing users immediately.
3. In **Authentication → URL Configuration → Redirect URLs**, add:
   - `https://rif-air.github.io/moneymate-/`
   - `https://rif-air.github.io/moneymate-/**`
   - `io.moneymate.app://auth-callback` *(required for Google Sign-In inside the Android APK!)*

## Viewing the Database Anytime

- Simply open `detabasss/index.html` in Google Chrome or Microsoft Edge anytime.
- Sign in with your Admin Email/Password (or paste your session-only Supabase `service_role` key in the second tab) to view all registered users, search/filter, inspect login history, and export CSV.
