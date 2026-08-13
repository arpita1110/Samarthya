-- Samarthya: gender on profiles + institution type on colleges
-- Migration 017: Gender drives institution-type filtering in the matching
-- engine (male profiles are excluded from women-only colleges; female from
-- men-only). Colleges carry an institutionType (co-ed default).
alter table public.profiles
  add column if not exists gender text default 'other';

alter table public.colleges
  add column if not exists institution_type text default 'co-ed';
