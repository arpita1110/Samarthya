-- Samarthya: Admin Curation Tables
-- Migration 003: research_gaps and unresolved_questions

create table public.research_gaps (
  id uuid primary key default gen_random_uuid(),
  query text not null,
  status text not null default 'empty',
  search_summary text,
  confidence text default 'low',
  student_id uuid references auth.users,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

create table public.unresolved_questions (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  profile_context jsonb,
  student_id uuid references auth.users,
  reviewed boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

alter table public.research_gaps enable row level security;
alter table public.unresolved_questions enable row level security;

create policy "Admins can read research gaps"
  on public.research_gaps
  for select
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.is_admin = true
    )
  );

create policy "System can insert research gaps"
  on public.research_gaps
  for insert
  with check (true);

create policy "Admins can update research gaps"
  on public.research_gaps
  for update
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.is_admin = true
    )
  );

create policy "Admins can read unresolved questions"
  on public.unresolved_questions
  for select
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.is_admin = true
    )
  );

create policy "System can insert unresolved questions"
  on public.unresolved_questions
  for insert
  with check (true);

create policy "Admins can update unresolved questions"
  on public.unresolved_questions
  for update
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.is_admin = true
    )
  );
