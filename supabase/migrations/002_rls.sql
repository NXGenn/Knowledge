-- Knowledge Pin — Row Level Security policies
-- Apply after 001_initial.sql

alter table public.profiles       enable row level security;
alter table public.batches        enable row level security;
alter table public.subjects       enable row level security;
alter table public.chapters       enable row level security;
alter table public.lectures       enable row level security;
alter table public.notes          enable row level security;
alter table public.enrollments    enable row level security;
alter table public.payments       enable row level security;
alter table public.announcements  enable row level security;

-- Helper: is_admin()
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
$$;

-- Helper: is_enrolled_in(batch)
create or replace function public.is_enrolled_in(b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.enrollments
    where user_id = auth.uid() and batch_id = b and status = 'active'
  )
$$;

-- -------- profiles --------
create policy "profiles: self read"    on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "profiles: self update"  on public.profiles for update using (id = auth.uid()) with check (id = auth.uid() and role = 'student');
create policy "profiles: admin manage" on public.profiles for all    using (public.is_admin()) with check (public.is_admin());

-- -------- batches (browsable by anyone; only enrollment gates content) --------
create policy "batches: read"          on public.batches for select using (true);
create policy "batches: admin manage"  on public.batches for all    using (public.is_admin()) with check (public.is_admin());

-- -------- subjects (readable if enrolled in parent batch) --------
create policy "subjects: enrolled read" on public.subjects for select
  using (public.is_enrolled_in(batch_id) or public.is_admin());
create policy "subjects: admin manage"  on public.subjects for all
  using (public.is_admin()) with check (public.is_admin());

-- -------- chapters (readable if enrolled in the subject's batch) --------
create policy "chapters: enrolled read" on public.chapters for select
  using (
    public.is_admin() or exists (
      select 1 from public.subjects s
      where s.id = chapters.subject_id and public.is_enrolled_in(s.batch_id)
    )
  );
create policy "chapters: admin manage"  on public.chapters for all
  using (public.is_admin()) with check (public.is_admin());

-- -------- lectures --------
create policy "lectures: enrolled read" on public.lectures for select
  using (
    public.is_admin() or exists (
      select 1 from public.chapters c
      join public.subjects s on s.id = c.subject_id
      where c.id = lectures.chapter_id and public.is_enrolled_in(s.batch_id)
    )
  );
create policy "lectures: admin manage"  on public.lectures for all
  using (public.is_admin()) with check (public.is_admin());

-- -------- notes --------
create policy "notes: enrolled read" on public.notes for select
  using (
    public.is_admin() or exists (
      select 1 from public.chapters c
      join public.subjects s on s.id = c.subject_id
      where c.id = notes.chapter_id and public.is_enrolled_in(s.batch_id)
    )
  );
create policy "notes: admin manage"  on public.notes for all
  using (public.is_admin()) with check (public.is_admin());

-- -------- enrollments (self read only; writes via Edge Function service role) --------
create policy "enrollments: self read"    on public.enrollments for select using (user_id = auth.uid() or public.is_admin());
create policy "enrollments: admin manage" on public.enrollments for all    using (public.is_admin()) with check (public.is_admin());

-- -------- payments (self read only; writes via Edge Function service role) --------
create policy "payments: self read"    on public.payments for select using (user_id = auth.uid() or public.is_admin());
create policy "payments: admin manage" on public.payments for all    using (public.is_admin()) with check (public.is_admin());

-- -------- announcements (any authenticated user reads) --------
create policy "announcements: read"        on public.announcements for select using (auth.uid() is not null);
create policy "announcements: admin manage" on public.announcements for all   using (public.is_admin()) with check (public.is_admin());

-- =========================
-- STORAGE: private "content" bucket
-- =========================
-- Create bucket 'content' as PRIVATE in Supabase Studio, then serve lectures/notes
-- via short-lived SIGNED URLs generated server-side (or client with the enrolled user's JWT).
-- Broad read policy: any active enrollment can read; tighten per-path if needed.
create policy "storage: enrolled read content"
  on storage.objects for select
  using (
    bucket_id = 'content' and (
      public.is_admin() or exists (
        select 1 from public.enrollments e where e.user_id = auth.uid() and e.status = 'active'
      )
    )
  );

create policy "storage: admin write content"
  on storage.objects for all
  using (bucket_id = 'content' and public.is_admin())
  with check (bucket_id = 'content' and public.is_admin());
