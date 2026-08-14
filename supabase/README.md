# Knowledge Pin — Supabase Deployment

This folder contains everything you need to move the mobile app from the local
mock backend (AsyncStorage) to a real Supabase project.

## 1. Create the project
1. https://supabase.com → New Project (free tier is fine)
2. Copy the **Project URL** and **anon public key** and add them to your frontend `.env`:
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon key>
   ```
3. Install the client:
   ```
   yarn expo install @supabase/supabase-js
   ```
   Then replace the internals of `/app/frontend/src/lib/supabase.ts` with a real
   `createClient(...)` and rewrite `auth`, `db`, `payments` in terms of Supabase queries.
   The table shapes match exactly.

## 2. Run the migrations
In the Supabase SQL editor, run in order:
1. `migrations/001_initial.sql` — schema + trigger
2. `migrations/002_rls.sql` — RLS + storage policies

## 3. Storage
Create a **private** bucket named `content` in Supabase Studio → Storage. RLS
policies from `002_rls.sql` will restrict reads to enrolled students only.

## 4. Edge Functions
```
supabase functions deploy create-payment-order
supabase functions deploy verify-payment
supabase functions deploy razorpay-webhook --no-verify-jwt
```

Set secrets:
```
supabase secrets set \
  RAZORPAY_KEY_ID=rzp_test_xxx \
  RAZORPAY_KEY_SECRET=xxx \
  RAZORPAY_WEBHOOK_SECRET=xxx
```

Add the webhook URL of `razorpay-webhook` to the Razorpay dashboard and select
`payment.captured` + `order.paid` events.

## 5. Seed a batch
```sql
insert into public.batches (name, description, price, duration, cover_url, syllabus)
values (
  'NEET 2026 Complete Program',
  'A rigorously designed 10-month coaching program…',
  24999,
  '10 months • 480+ live hours',
  'https://your-cdn/cover.jpg',
  '[{"title":"Physics","topics":["Mechanics","Thermodynamics"]}]'::jsonb
);
```

## Architecture
```
STUDENT APP  ─►  SUPABASE (Auth + Postgres + Storage + Edge Functions)
                        │
                        └─►  Razorpay (server-side via Edge Function)
```

No traditional REST backend, no separate DB, no other storage provider.
