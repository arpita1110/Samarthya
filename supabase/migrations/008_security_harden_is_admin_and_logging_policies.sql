-- Samarthya: Security hardening
-- Migration 008: Protect is_admin + tighten logging-table INSERT policies
--
-- Problem: the "Users manage own profile" for-all policy
-- (using/with check auth.uid() = id) let any authenticated user run
--   update profiles set is_admin = true where id = <self>
-- defeating every admin-gated RLS policy (colleges, scholarships,
-- research_gaps, unresolved_questions all key off profiles.is_admin).
--
-- Fix: a BEFORE UPDATE trigger blocks is_admin changes unless the caller is
-- an existing admin or the service role (which bypasses RLS and has
-- auth.uid() = null). Column-level REVOKE is added as defense in depth.
-- Logging-table INSERT policies are scoped to the acting user's own rows.

create or replace function public.prevent_non_admin_is_admin_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.is_admin is distinct from old.is_admin then
    -- Service role (admin management) bypasses RLS; auth.uid() is null.
    if auth.uid() is null then
      return new;
    end if;
    -- An existing admin may promote/demote.
    if exists (
      select 1 from public.profiles
      where id = auth.uid() and is_admin = true
    ) then
      return new;
    end if;
    raise exception 'Only administrators can modify the is_admin flag';
  end if;
  return new;
end;
$$;

drop trigger if exists prevent_non_admin_is_admin_write on public.profiles;
create trigger prevent_non_admin_is_admin_write
  before update on public.profiles
  for each row
  execute function public.prevent_non_admin_is_admin_write();

-- Defense in depth: revoke column-level UPDATE on is_admin from anon/authenticated.
revoke update(is_admin) on public.profiles from anon, authenticated;

-- Scope logging-table INSERTs to the acting user's own rows so the public
-- anon key cannot forge student_id or pollute. Server-side logging uses the
-- service role (bypasses RLS), so this only gates anon callers.
drop policy if exists "System can insert research gaps" on public.research_gaps;
create policy "Users can insert own research gaps"
  on public.research_gaps
  for insert
  with check (student_id = auth.uid());

drop policy if exists "System can insert unresolved questions" on public.unresolved_questions;
create policy "Users can insert own unresolved questions"
  on public.unresolved_questions
  for insert
  with check (student_id = auth.uid());
