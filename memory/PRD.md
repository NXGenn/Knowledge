# Knowledge Pin — Product Requirements Document

## Overview
A minimal, iOS-native-clean student mobile app for a single-batch coaching
program. Built on React Native / Expo (student) with a Supabase-shaped data
layer that is currently backed by a local AsyncStorage mock and is ready to
swap in real Supabase Auth + Postgres + Storage + Edge Functions with zero
UI changes.

## Personas
- **Student**: signs up, browses the batch, enrolls via Razorpay, consumes
  PDFs / handwritten notes / class recordings, reads announcements.
- **Admin** (future, web): manages batches, content, announcements, students.

## Core flows (v1)
1. **Auth** — email + password sign-up / sign-in with local session persistence.
2. **Home Dashboard** — greeting, active-batch hero card, quick actions
   (PDFs / Notes / Videos), recent announcements.
3. **Batch Detail** — hero image, syllabus per subject, feature list, sticky
   glassmorphic "Enroll now — ₹X" footer CTA.
4. **Checkout (mock Razorpay)** — review → processing → success/error → returns
   to home with active enrollment.
5. **Content Library** — filter by type (All / PDFs / Notes / Videos) and by
   subject (All / Physics / Chemistry / Biology) with row-based cards.
6. **PDF Viewer** — WebView + Google Docs viewer.
7. **Video Player** — inline HTML5 video via WebView.
8. **Notes Viewer** — clean typographic reader.
9. **Announcements** — chronological feed + detail screen.
10. **Profile** — user card, enrollment status pill, payment history, sign out.

## Design
See `/app/design_guidelines.json`. Personality: **iOS-Native Clean**. Palette:
Sage Green (#2B5F4A) + neutral slate. 4-tab bottom nav with glass background.

## Data model (Supabase Postgres — see /app/supabase/migrations)
- `profiles`, `batches`, `enrollments`, `payments`, `content`, `announcements`
- RLS: students read only their own rows; content readable only when enrolled;
  storage bucket `content` is private, gated by `is_enrolled()`.

## Payments
Razorpay via three Supabase Edge Functions:
- `create-payment-order` (server creates order + payment row)
- `verify-payment` (HMAC signature verify → mark paid → activate enrollment)
- `razorpay-webhook` (belt-and-braces via webhook)

For v1 the flow is fully mocked; the real edge-function TypeScript lives in
`/app/supabase/functions/` ready to deploy.

## Known mocks / future work
- **MOCKED**: Razorpay checkout (client-side simulation of order + verify).
- **MOCKED**: Backend — currently AsyncStorage; replace with real Supabase
  client once URL + anon key are provided (see `/app/supabase/README.md`).
- Admin web (Next.js) is not built in v1; scoped for a subsequent iteration.
- Push notifications not wired in v1 (per user choice).
