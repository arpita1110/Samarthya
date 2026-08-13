-- Samarthya: entrance-exam results on profile
-- Migration 014: Admissions in India are rank-based (JEE Mains/Advanced, NEET,
-- state CETs like KCET/MHT-CET, COMEDK, etc.), not 12th % (which is a minimum-
-- eligibility gate). This stores the student's exam results so matching compares
-- ranks.
--
-- Shape: [{ "exam": "JEE_MAINS", "percentile": 95.3, "rank": 42000 },
--         { "exam": "KCET", "rank": 12000, "stateCet": "Karnataka" }, ...]
alter table public.profiles
  add column if not exists entrance_exams jsonb default '[]'::jsonb;
