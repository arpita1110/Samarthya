-- Samarthya: Reliable RLS check
-- Migration 010: check_rls(table_name) reads pg_class.relrowsecurity directly,
-- replacing the fragile string-matching heuristic in /api/admin/rls-verify.
create or replace function public.check_rls(table_name text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select c.relrowsecurity
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relname = table_name
  limit 1;
$$;

-- Admin-only tool: not callable by anon/authenticated via the public API.
revoke execute on function public.check_rls(text) from anon, authenticated, public;
