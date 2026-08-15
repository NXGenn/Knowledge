-- Knowledge Pin — initial schema
-- Run in Supabase SQL editor (or `supabase db push`).
-- Content hierarchy: batches -> subjects -> chapters -> (lectures | notes)

-- =========================
-- PROFILES (mirrors auth.users)
-- =========================
create type public.user_role as enum ('student', 'admin');

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  phone text,
  role public.user_role not null default 'student',
  created_at timestamptz not null default now()
);
create index if not exists idx_profiles_role on public.profiles(role);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, phone)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''),
          new.email, new.raw_user_meta_data->>'phone');
  return new;
end;$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =========================
-- BATCHES
-- =========================
create table if not exists public.batches (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null,
  price integer not null check (price >= 0),
  duration text not null,
  cover_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- =========================
-- SUBJECTS (belong to a batch)
-- =========================
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.batches(id) on delete cascade,
  name text not null,
  icon text,
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists idx_subjects_batch on public.subjects(batch_id);

-- =========================
-- CHAPTERS (belong to a subject)
-- =========================
create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  name text not null,
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists idx_chapters_subject on public.chapters(subject_id);

-- =========================
-- LECTURES (belong to a chapter) — YouTube-backed
-- =========================
create table if not exists public.lectures (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  title text not null,
  youtube_video_id text not null,  -- extracted from admin-entered YouTube URL
  duration_min integer,
  description text,
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists idx_lectures_chapter on public.lectures(chapter_id);

-- =========================
-- NOTES (belong to a chapter) — private Storage PDFs
-- =========================
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  title text not null,
  storage_path text not null,       -- key inside the private 'content' storage bucket
  description text,
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists idx_notes_chapter on public.notes(chapter_id);

-- =========================
-- ENROLLMENTS
-- =========================
create type public.enrollment_status as enum ('pending', 'active', 'expired');

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  batch_id uuid not null references public.batches(id) on delete cascade,
  status public.enrollment_status not null default 'pending',
  enrolled_at timestamptz not null default now(),
  unique (user_id, batch_id)
);
create index if not exists idx_enrollments_user on public.enrollments(user_id);

-- =========================
-- PAYMENTS
-- =========================
create type public.payment_status as enum ('created', 'paid', 'failed');

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  batch_id uuid not null references public.batches(id) on delete cascade,
  razorpay_order_id text not null unique,
  razorpay_payment_id text,
  amount integer not null check (amount >= 0),
  status public.payment_status not null default 'created',
  created_at timestamptz not null default now()
);
create index if not exists idx_payments_user on public.payments(user_id);
create index if not exists idx_payments_order on public.payments(razorpay_order_id);

-- =========================
-- ANNOUNCEMENTS
-- =========================
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists idx_announcements_published on public.announcements(published_at desc);
