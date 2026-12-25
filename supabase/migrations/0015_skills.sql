-- Skills: a granular skill or responsibility under exactly one parent, either a
-- Competency or a Job Type, mapped many-to-many to Achievements.
--
-- A Competency-parented Skill makes its Achievements count under that
-- Competency (computed in achievement_relevant_competencies, never stored).
-- A Job Type-parented Skill deliberately has NO effect on Job Type relevance.

create table skills (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  competency_id uuid references competencies(id) on delete cascade,
  job_type_id uuid references job_types(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint skills_exactly_one_parent check (num_nonnulls(competency_id, job_type_id) = 1),
  unique (competency_id, name),
  unique (job_type_id, name)
);

create table achievement_skills (
  achievement_id uuid not null references achievements(id) on delete cascade,
  skill_id uuid not null references skills(id) on delete cascade,
  primary key (achievement_id, skill_id)
);
create index achievement_skills_skill_id_idx on achievement_skills (skill_id);

-- Direct Competencies UNION those inherited from Skills. An Achievement can
-- appear twice for one Competency (once per source).
create view achievement_relevant_competencies with (security_invoker = true) as
  select achievement_id, competency_id, 'direct'::text as source
  from achievement_competencies
  union
  select a.achievement_id, s.competency_id, 'inherited'::text as source
  from achievement_skills a
  join skills s on s.id = a.skill_id
  where s.competency_id is not null;

alter table skills enable row level security;
create policy "authenticated_all_access" on skills
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

alter table achievement_skills enable row level security;
create policy "authenticated_all_access" on achievement_skills
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
