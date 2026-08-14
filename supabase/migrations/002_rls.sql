-- Knowledge Pin — Row Level Security policies
-- Apply after 001_initial.sql

alter table public.profiles       enable row level security;
alter table public.batches        enable row level security;
alter table public.enrollments    enable row level security;
alter table public.payments       enable row level security;
alter table public.content        enable row level security;
alter table public.announcements  enable row level security;

-- Helper: is_admin()
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
$$;

-- Helper: is_enrolled()  (has any active enrollment)
create or replace function public.is_enrolled() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.enrollments
    where user_id = auth.uid() and status = 'active'
  )
$$;

-- -------- profiles --------
create policy "profiles: self read"        on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "profiles: self update"      on public.profiles for update using (id = auth.uid()) with check (id = auth.uid() and role = 'student');
create policy "profiles: admin manage"     on public.profiles for all    using (public.is_admin()) with check (public.is_admin());

-- -------- batches --------
create policy "batches: read"              on public.batches for select using (true);
create policy "batches: admin manage"      on public.batches for all    using (public.is_admin()) with check (public.is_admin());

-- -------- enrollments --------
-- Students can READ only their own enrollment. Writes are exclusively via Edge Function using service role.
create policy "enrollments: self read"     on public.enrollments for select using (user_id = auth.uid() or public.is_admin());
create policy "enrollments: admin manage"  on public.enrollments for all    using (public.is_admin()) with check (public.is_admin());

-- -------- payments --------
create policy "payments: self read"        on public.payments for select using (user_id = auth.uid() or public.is_admin());
create policy "payments: admin manage"     on public.payments for all    using (public.is_admin()) with check (public.is_admin());
-- Payment inserts/updates happen ONLY via the Edge Functions (create-payment-order / verify-payment / razorpay-webhook)
-- which use the service_role key.

-- -------- content --------
-- Only enrolled students (or admins) can read content. Admins manage.
create policy "content: enrolled read"     on public.content for select using (public.is_enrolled() or public.is_admin());
create policy "content: admin manage"      on public.content for all    using (public.is_admin()) with check (public.is_admin());

-- -------- announcements --------
-- Any authenticated user can read announcements. Admins manage.
create policy "announcements: read"        on public.announcements for select using (auth.uid() is not null);
create policy "announcements: admin manage" on public.announcements for all   using (public.is_admin()) with check (public.is_admin());

-- =========================
-- STORAGE: private "content" bucket
-- =========================
-- Create bucket 'content' as PRIVATE in Supabase Studio, then apply:
create policy "storage: enrolled can read content"
  on storage.objects for select
  using (bucket_id = 'content' and (public.is_enrolled() or public.is_admin()));

create policy "storage: admin write content"
  on storage.objects for all
  using (bucket_id = 'content' and public.is_admin())
  with check (bucket_id = 'content' and public.is_admin());
