-- Samarthya: Stream Confirmation Columns
-- Migration 006: confirmed_stream and confirmed_specialization

alter table public.profiles
  add column confirmed_stream text,
  add column confirmed_specialization text;
