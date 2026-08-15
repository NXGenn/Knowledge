# Knowledge Pin — Supabase Deployment

This wires the Expo student app to **real Supabase** (Auth + Postgres + RLS +
private Storage + Edge Functions + Razorpay). The app runs in **dual mode**:

- **No env vars** → local AsyncStorage mock (preview works out of the box).
- **Both env vars present** → real Supabase, automatically. No code changes.

---

## 1. Add the two client env vars
In `frontend/.env` add:
```
EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon / publishable key>
```
Get both from Supabase → **Settings → API**. Then restart Expo. The moment
these exist, the app talks to your real project.

> The `anon`/publishable key is **client-safe**; RLS is the security boundary.
> Never put the `service_role` or any secret key in the app or `.env`.

## 2. Run the SQL (Supabase → SQL Editor), in order
1. `migrations/001_initial.sql` — schema + `handle_new_user` trigger
2. `migrations/002_rls.sql` — RLS policies + storage policies
3. `migrations/003_reconcile_and_seed.sql` — reconciles lecture/note columns to
   the YouTube + storage model **and** seeds demo content (only if empty)

> Already ran an older `001`? Just run `003` — it renames
> `lectures.video_url → youtube_video_id`, drops `thumbnail_url`, and renames
> `notes.pdf_url → storage_path` safely.

## 3. Auth setting (important)
Supabase → **Authentication → Providers → Email** → turn **"Confirm email" OFF**
for the mobile sign-up-then-use flow (otherwise new users must confirm via email
before they can sign in). Keep it ON only if you add an email-confirmation UI.

## 4. Private Storage bucket for PDFs
Supabase → **Storage** → create a bucket named **`content`** with **Public
disabled**. The RLS policy from `002_rls.sql` lets only actively-enrolled
students read it; the app requests a 5-minute **signed URL** per PDF.
Upload your note PDFs to the paths referenced in `notes.storage_path`
(e.g. `samples/newton-laws.pdf`).

## 5. Lectures = YouTube
Lectures store only a **YouTube video ID** (`youtube_video_id`). The admin pastes
a YouTube URL; extract the ID (`src/lib/youtube.ts → extractYouTubeId`). The app
plays it with the **privacy-enhanced** `youtube-nocookie.com` embed.

## 6. Razorpay via Edge Functions
```
supabase login
supabase link --project-ref <project-ref>
supabase functions deploy create-payment-order
supabase functions deploy verify-payment
supabase functions deploy razorpay-webhook --no-verify-jwt
supabase secrets set \
  RAZORPAY_KEY_ID=rzp_test_xxx \
  RAZORPAY_KEY_SECRET=xxx \
  RAZORPAY_WEBHOOK_SECRET=xxx
```
Add the deployed `razorpay-webhook` URL in the Razorpay dashboard and subscribe
to `payment.captured` + `payment.failed`.

Flow (already wired in the app when env vars exist):
```
app → create-payment-order (Edge Fn) → order_id + key_id
    → Razorpay Checkout (WebView, Expo-Go friendly)
    → verify-payment (Edge Fn, HMAC signature) → enrollment = active
    → razorpay-webhook (backup confirmation)
```
Without deployed functions the app stays on the **mock** payment flow.

## 7. Admin user (optional)
Create the user in **Authentication → Users**, then in SQL Editor:
```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data,'{}'::jsonb) || jsonb_build_object('role','admin')
where email = 'admin@example.com';
-- then set the profile role too:
update public.profiles set role = 'admin' where email = 'admin@example.com';
```
The user must sign out/in to refresh their JWT for admin RLS to take effect.

## Architecture
```
STUDENT APP (Expo) ─► SUPABASE (Auth · Postgres · RLS · Storage · Edge Functions)
                                    └─► Razorpay (server-side only)
```
No separate REST backend, database, auth server, or storage provider.
