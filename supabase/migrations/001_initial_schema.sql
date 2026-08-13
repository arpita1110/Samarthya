-- Samarthya: Initial Schema
-- Migration 001: Create core tables with RLS

-- Extensions
create extension if not exists "uuid-ossp";

-- Profiles table (user-scoped, linked to Supabase Auth)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text not null default '',
  is_admin boolean default false,
  tenth_pct numeric(5,2) not null default 0,
  twelfth_agg numeric(5,2) not null default 0,
  pcm_pct numeric(5,2),
  pcb_pct numeric(5,2),
  category text default 'General',
  family_income_lpa numeric(10,2) not null default 0,
  state_domicile text not null default '',
  qualitative_interests jsonb default '[]'::jsonb,
  preferred_districts jsonb default '[]'::jsonb,
  current_step integer default 1,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- Colleges table (public read, admin write via RLS)
create table public.colleges (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  state text not null,
  district text not null,
  course_code text not null,
  annual_tuition numeric(10,2) not null,
  historical_cutoff_pct numeric(5,2) not null,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- Scholarships table (public read, admin write via RLS)
create table public.scholarships (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  min_twelfth_pct numeric(5,2) default 0.00,
  max_income_lpa numeric(10,2),
  eligible_categories text[],
  eligible_states text[],
  annual_amount numeric(10,2) not null,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.colleges enable row level security;
alter table public.scholarships enable row level security;

-- RLS Policies
create policy "Users manage own profile"
  on public.profiles
  for all
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Allow public read to colleges"
  on public.colleges
  for select
  using (true);

create policy "Admins can manage colleges"
  on public.colleges
  for all
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.is_admin = true
    )
  );

create policy "Allow public read to scholarships"
  on public.scholarships
  for select
  using (true);

create policy "Admins can manage scholarships"
  on public.scholarships
  for all
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.is_admin = true
    )
  );

-- Seed data: Sample Indian colleges
insert into public.colleges (name, state, district, course_code, annual_tuition, historical_cutoff_pct) values
  ('RV College of Engineering', 'Karnataka', 'Bangalore Urban', 'B.Tech-CSE', 180000, 92.0),
  ('BMS College of Engineering', 'Karnataka', 'Bangalore Urban', 'B.Tech-CSE', 160000, 88.0),
  ('PES University', 'Karnataka', 'Bangalore Urban', 'B.Tech-CSE', 350000, 85.0),
  ('PSG College of Technology', 'Tamil Nadu', 'Coimbatore', 'B.Tech-CSE', 120000, 94.0),
  ('VIT Vellore', 'Tamil Nadu', 'Vellore', 'B.Tech-CSE', 300000, 80.0),
  ('Delhi Technological University', 'Delhi', 'North Delhi', 'B.Tech-CSE', 160000, 96.0),
  ('IIIT Hyderabad', 'Telangana', 'Hyderabad', 'B.Tech-CSE', 280000, 97.5),
  ('NIT Karnataka', 'Karnataka', 'Dakshina Kannada', 'B.Tech-CSE', 150000, 93.0),
  ('Manipal Institute of Technology', 'Karnataka', 'Udupi', 'B.Tech-CSE', 450000, 78.0),
  ('Jadavpur University', 'West Bengal', 'Kolkata', 'B.Tech-CSE', 24000, 95.0);

-- Seed data: Sample scholarships (based on real Indian government schemes)
insert into public.scholarships (title, min_twelfth_pct, max_income_lpa, eligible_categories, eligible_states, annual_amount) values
  ('National Means-cum-Merit Scholarship', 55.0, 1.5, null, null, 12000),
  ('Post-Matric Scholarship for SC Students', 0.0, 2.5, ARRAY['SC'], null, 15000),
  ('Post-Matric Scholarship for ST Students', 0.0, 2.5, ARRAY['ST'], null, 15000),
  ('Central Sector Scholarship for College Students', 80.0, 8.0, null, null, 10000),
  ('Karnataka E-Pass Vidya Siri', 50.0, 3.5, ARRAY['SC', 'ST', 'OBC'], ARRAY['Karnataka'], 25000),
  ('Tamil Nadu Chief Minister Merit Scholarship', 75.0, 2.0, null, ARRAY['Tamil Nadu'], 20000),
  ('Delhi Higher Education Merit Scholarship', 70.0, 4.0, null, ARRAY['Delhi'], 15000),
  ('Lakshya Scholarship for Engineering', 85.0, 5.0, null, null, 50000),
  ('Pragati Scholarship for Girl Students', 70.0, 8.0, null, null, 30000),
  ('PM-SHRI Scholarship for Excellence', 90.0, 6.0, null, null, 75000);
