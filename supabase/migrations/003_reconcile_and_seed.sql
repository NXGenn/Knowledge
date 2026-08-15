-- Knowledge Pin — 003 reconcile + seed
-- Run this AFTER 001_initial.sql + 002_rls.sql.
-- It (a) reconciles the lectures/notes columns to the YouTube + private-storage
-- model, and (b) seeds demo content ONLY if the batches table is empty.

-- ---------- (a) Column reconciliation (safe / idempotent) ----------
do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema='public' and table_name='lectures' and column_name='video_url') then
    alter table public.lectures rename column video_url to youtube_video_id;
  end if;
  if exists (select 1 from information_schema.columns
             where table_schema='public' and table_name='lectures' and column_name='thumbnail_url') then
    alter table public.lectures drop column thumbnail_url;
  end if;
  if exists (select 1 from information_schema.columns
             where table_schema='public' and table_name='notes' and column_name='pdf_url') then
    alter table public.notes rename column pdf_url to storage_path;
  end if;
end $$;

-- ---------- (b) Seed demo content (only when empty) ----------
do $$
begin
  if exists (select 1 from public.batches) then
    raise notice 'batches already present — skipping seed';
    return;
  end if;

  -- Batches
  insert into public.batches (name, description, price, duration, cover_url) values
    ('NEET 2026 Complete Program',
     'A rigorous 10-month coaching program covering Physics, Chemistry and Biology with weekly tests, live doubt sessions and a curated study bank.',
     24999, '10 months • 480+ live hours',
     'https://images.unsplash.com/photo-1649861742672-20152f77c1f5?crop=entropy&cs=srgb&fm=jpg&q=85'),
    ('JEE Main 2026 Crash Course',
     'An intensive 4-month crash course for JEE Main aspirants covering Physics, Chemistry and Mathematics with daily practice problems.',
     14999, '4 months • 220+ live hours',
     'https://images.unsplash.com/photo-1637088059531-4ffcc89d0dd3?crop=entropy&cs=srgb&fm=jpg&q=85');

  -- Subjects
  insert into public.subjects (batch_id, name, icon, position)
  select b.id, v.name, v.icon, v.position
  from public.batches b
  join (values
    ('NEET 2026 Complete Program','Physics','zap',1),
    ('NEET 2026 Complete Program','Chemistry','droplet',2),
    ('NEET 2026 Complete Program','Biology','heart',3),
    ('JEE Main 2026 Crash Course','Physics','zap',1),
    ('JEE Main 2026 Crash Course','Chemistry','droplet',2),
    ('JEE Main 2026 Crash Course','Mathematics','divide',3)
  ) as v(batch_name,name,icon,position) on b.name = v.batch_name;

  -- Chapters
  insert into public.chapters (subject_id, name, position)
  select s.id, v.name, v.position
  from public.subjects s
  join public.batches b on b.id = s.batch_id
  join (values
    ('NEET 2026 Complete Program','Physics','Units & Measurements',1),
    ('NEET 2026 Complete Program','Physics','Kinematics',2),
    ('NEET 2026 Complete Program','Physics','Laws of Motion',3),
    ('NEET 2026 Complete Program','Physics','Work, Energy & Power',4),
    ('NEET 2026 Complete Program','Chemistry','Some Basic Concepts',1),
    ('NEET 2026 Complete Program','Chemistry','Structure of Atom',2),
    ('NEET 2026 Complete Program','Biology','Cell — The Unit of Life',1),
    ('NEET 2026 Complete Program','Biology','Genetics & Evolution',2),
    ('JEE Main 2026 Crash Course','Physics','Rotational Motion',1),
    ('JEE Main 2026 Crash Course','Mathematics','Sets & Relations',1),
    ('JEE Main 2026 Crash Course','Mathematics','Trigonometry',2)
  ) as v(batch_name,subject_name,name,position)
  on b.name = v.batch_name and s.name = v.subject_name;

  -- Lectures (YouTube video IDs)
  insert into public.lectures (chapter_id, title, youtube_video_id, duration_min, description, position)
  select c.id, v.title, v.yt, v.dur, v.descr, v.position
  from public.chapters c
  join public.subjects s on s.id = c.subject_id
  join public.batches b on b.id = s.batch_id
  join (values
    ('NEET 2026 Complete Program','Physics','Laws of Motion','Introduction to Newton''s Laws','kKKM8Y-u7ds',42,'The three laws of motion with intuition and everyday examples.',1),
    ('NEET 2026 Complete Program','Physics','Laws of Motion','Friction & Its Applications','fo_pmp5rtzo',38,'Static vs kinetic friction, laws of friction and problem solving.',2),
    ('NEET 2026 Complete Program','Physics','Laws of Motion','Circular Motion & Banking','b6ONhSjJPXo',45,'Centripetal force, banking of roads and conical pendulum.',3),
    ('NEET 2026 Complete Program','Physics','Kinematics','Motion in a Straight Line','ZM8ECpBuQYE',50,'Displacement, velocity, acceleration and equations of motion.',1),
    ('NEET 2026 Complete Program','Physics','Kinematics','Projectile Motion','M5uOIy-JT2o',40,'Range, height, time of flight and trajectory equations.',2),
    ('NEET 2026 Complete Program','Biology','Cell — The Unit of Life','Prokaryotic vs Eukaryotic Cells','8IlzKri08kk',55,'Structural differences and cell organelles overview.',1),
    ('JEE Main 2026 Crash Course','Physics','Rotational Motion','Moment of Inertia','fXW-QjBsruE',48,'Definition, theorems and standard bodies.',1)
  ) as v(batch_name,subject_name,chapter_name,title,yt,dur,descr,position)
  on b.name = v.batch_name and s.name = v.subject_name and c.name = v.chapter_name;

  -- Notes (private storage paths — upload matching PDFs to bucket 'content')
  insert into public.notes (chapter_id, title, storage_path, description, position)
  select c.id, v.title, v.path, v.descr, v.position
  from public.chapters c
  join public.subjects s on s.id = c.subject_id
  join public.batches b on b.id = s.batch_id
  join (values
    ('NEET 2026 Complete Program','Physics','Laws of Motion','Newton''s Laws — Handwritten Notes','samples/newton-laws.pdf','Complete class notes with solved examples.',1),
    ('NEET 2026 Complete Program','Physics','Laws of Motion','Free Body Diagram Practice Sheet','samples/fbd-practice.pdf','25 FBD problems with answer key.',2),
    ('NEET 2026 Complete Program','Physics','Units & Measurements','Dimensional Analysis Formula Book','samples/dimensional-analysis.pdf','All formulas + significant figures rules.',1),
    ('NEET 2026 Complete Program','Chemistry','Structure of Atom','Quantum Numbers Summary','samples/quantum-numbers.pdf','One-page revision sheet.',1),
    ('NEET 2026 Complete Program','Biology','Genetics & Evolution','Mendelian Genetics Cheat Sheet','samples/mendelian-genetics.pdf','Monohybrid, dihybrid crosses and exceptions.',1),
    ('JEE Main 2026 Crash Course','Mathematics','Trigonometry','Trigonometric Identities Master List','samples/trig-identities.pdf','Every identity you need for JEE.',1)
  ) as v(batch_name,subject_name,chapter_name,title,path,descr,position)
  on b.name = v.batch_name and s.name = v.subject_name and c.name = v.chapter_name;

  -- Announcements
  insert into public.announcements (title, content) values
    ('Weekly Test #12 — Physics Full Syllabus','The weekly test will be held on Sunday, 10 AM sharp. Syllabus covers Mechanics, Thermodynamics and Optics. Please log in 10 minutes early.'),
    ('New Chemistry Recording Uploaded','A recording on Structure of Atom is now available under NEET → Chemistry → Structure of Atom → Lectures.'),
    ('Doubt Session Reschedule','Tomorrow''s Biology doubt session has been moved from 7 PM to 8 PM. Zoom link remains the same.');

  raise notice 'seed complete';
end $$;
