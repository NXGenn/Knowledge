-- Knowledge Pin — initial schema
-- Run this in your Supabase SQL editor (or via `supabase db push`).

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

-- Auto-create profile on sign up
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
  syllabus jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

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
-- CONTENT
-- =========================
create type public.content_type as enum ('pdf', 'note', 'recording');

create table if not exists public.content (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject text not null,
  topic text not null,
  type public.content_type not null,
  storage_path text not null, -- key inside supabase storage bucket 'content'
  description text,
  duration_min integer,
  pages integer,
  created_at timestamptz not null default now()
);
create index if not exists idx_content_subject on public.content(subject);
create index if not exists idx_content_type on public.content(type);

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
