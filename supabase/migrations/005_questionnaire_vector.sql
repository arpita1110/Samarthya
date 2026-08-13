-- Samarthya: Questionnaire Vector Column
-- Migration 005: questionnaire_vector JSONB column

alter table public.profiles
  add column questionnaire_vector jsonb;
