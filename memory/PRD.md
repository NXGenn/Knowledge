# Knowledge Pin — Product Requirements Document

## Overview
Minimal, iOS-native-clean student mobile app (React Native / Expo) for coaching
batches. Backend is **Supabase-only** by design, implemented in **dual mode**:
- No env vars → local AsyncStorage mock (preview works instantly).
- `EXPO_PUBLIC_SUPABASE_URL` + `EXPO_PUBLIC_SUPABASE_ANON_KEY` present → real
  Supabase Auth + Postgres + RLS + private Storage + Edge Functions, with zero
  UI/code changes.

## Personas
- **Student**: signs up, browses batches, purchases (Razorpay), consumes
  YouTube lectures + private-storage PDF notes, reads announcements.
- **Admin** (future, web): manages batches/subjects/chapters/lectures/notes/
  announcements/students; only admin can write (enforced via RLS `app_metadata`).

## Content hierarchy (fully DB-driven)
`Batch → Subject → Chapter → (Lectures | Notes)` — nothing hardcoded; new rows
added by an admin appear automatically.
- Lecture: `title, youtube_video_id, duration_min, description, chapter_id`
- Note: `title, storage_path (private bucket 'content'), description, chapter_id`

## Core flows (v1) — all implemented & tested (mock)
1. Auth (email/password) with session persistence.
2. Browse Batches — Purchase / Go-to-Class button driven by real enrollment.
3. Purchase → Razorpay → verify → enrollment active → button flips.
4. Go to Class → Subjects → Chapters → Chapter (Lectures | Notes tabs).
5. Lecture → privacy-enhanced YouTube (`youtube-nocookie`) player.
6. Note → 5-min signed URL from private Supabase Storage → PDF viewer.
7. Announcements feed + detail. Profile with My Batches + payment history.

## Payments (Razorpay, Supabase-only)
Real mode uses Edge Functions `create-payment-order` → Razorpay Checkout
(WebView, Expo-Go friendly) → `verify-payment` (HMAC) → enrollment active;
`razorpay-webhook` as backup. Mock mode simulates the whole flow.

## Files
- App: `/app/frontend/app/**`, shared `/app/frontend/src/**`
- Backend facade: `src/lib/supabase.ts` (switches mock/real)
  - `src/lib/real-backend.ts` (Supabase), `src/lib/mock-backend.ts` (AsyncStorage)
  - `src/lib/supabase-client.ts` (client + hasSupabase), `src/lib/youtube.ts`
- SQL + functions: `/app/supabase/**` (001 schema, 002 RLS, 003 reconcile+seed,
  functions/*, README with full setup)

## Implemented (2026-06)
- Full Batch→Subject→Chapter→Lectures/Notes hierarchy, data-driven.
- Dual-mode real Supabase (auth/db/storage) + YouTube lectures + signed-URL PDFs.
- Razorpay via Edge Functions + WebView checkout (real) and mock fallback.

## Pending / user actions to go fully live
- User must add the two `EXPO_PUBLIC_SUPABASE_*` env vars.
- Run SQL 001/002/003; disable email confirmation; create private `content`
  bucket + upload PDFs; deploy 3 Edge Functions + set Razorpay secrets.
- Admin web (Next.js) not in v1.

## Known limitations
- Video WebView shows "unsupported platform" in the **web preview only**;
  plays correctly in Expo Go on a device.
- Real end-to-end payment/PDF requires the user's deployed functions + bucket.
