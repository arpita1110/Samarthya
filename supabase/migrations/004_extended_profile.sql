-- Samarthya: Extended Profile Fields
-- Migration 004: passing_year, hobbies, current_location, preferred_education_city

alter table public.profiles
  add column passing_year integer,
  add column hobbies jsonb default '[]'::jsonb,
  add column current_location text,
  add column preferred_education_city text;
