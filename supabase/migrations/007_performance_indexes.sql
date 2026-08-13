-- Samarthya: Performance Indexes
-- Migration 007: Indexes on commonly filtered columns

-- research_gaps lookups
create index idx_research_gaps_student_id on public.research_gaps (student_id);
create index idx_research_gaps_status on public.research_gaps (status);

-- unresolved_questions lookups
create index idx_unresolved_questions_student_id on public.unresolved_questions (student_id);
create index idx_unresolved_questions_reviewed on public.unresolved_questions (reviewed);

-- scholarships array filtering
create index idx_scholarships_eligible_categories on public.scholarships using gin (eligible_categories);
