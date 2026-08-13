-- Samarthya: shortlisted colleges on profile
-- Migration 012: Stores the 3 (college + department) pairs the student picks on
-- the colleges page, so compare computes final recommendations from exactly
-- those options rather than the entire DB.
alter table public.profiles
  add column if not exists shortlisted_colleges jsonb default '[]'::jsonb;
