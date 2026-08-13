-- Samarthya: cascade deletes on logging tables
-- Migration 016: research_gaps.student_id and unresolved_questions.student_id
-- referenced auth.users WITHOUT on delete cascade. Deleting a user account
-- (which cascades to profiles) would fail with a FK violation if logging rows
-- exist. Align them with profiles.id behavior.
alter table public.research_gaps
  drop constraint if exists research_gaps_student_id_fkey,
  add constraint research_gaps_student_id_fkey
    foreign key (student_id) references auth.users(id) on delete cascade;

alter table public.unresolved_questions
  drop constraint if exists unresolved_questions_student_id_fkey,
  add constraint unresolved_questions_student_id_fkey
    foreign key (student_id) references auth.users(id) on delete cascade;
