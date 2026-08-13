-- Samarthya: per-user scholarships cache
-- Migration 015: Live-researched scholarships for THIS student are persisted
-- here by the scholarships-research route, so the colleges + compare pages
-- compute net-cost against scholarships that actually apply to the student
-- (not the generic curated table). Per-user by construction (lives on the
-- profile row); refreshed whenever scholarship research re-runs.
alter table public.profiles
  add column if not exists scholarships_cache jsonb default '[]'::jsonb;
