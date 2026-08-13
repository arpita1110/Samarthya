-- Samarthya: Data provenance + department
-- Migration 011: Adds source tracking to colleges & scholarships (so the
-- curated DB can distinguish verified from unverified rows) and a real
-- department column to colleges. Scholarships default to verified=false
-- (last_verified_at IS NULL) until an admin checks them — honest about the
-- stale seed data per the vision doc's "stale scholarship info is worse
-- than none" rule.

alter table public.colleges
  add column if not exists department text,
  add column if not exists source_url text,
  add column if not exists last_verified_at timestamptz;

alter table public.scholarships
  add column if not exists source_url text,
  add column if not exists last_verified_at timestamptz,
  add column if not exists verified boolean default false;

-- Backfill department from course_code for seed colleges where the code
-- follows the "Degree-Department" pattern (e.g. "B.Tech-CSE" -> "CSE").
update public.colleges
  set department = split_part(course_code, '-', 2)
  where department is null and course_code like '%-%';

create index if not exists idx_scholarships_verified on public.scholarships (verified);
create index if not exists idx_colleges_last_verified on public.colleges (last_verified_at);
