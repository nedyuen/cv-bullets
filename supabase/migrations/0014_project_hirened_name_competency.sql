-- Records columns that were first added directly to the database (migration
-- "add_project_hirened_mapping_and_competency"), so the repo can rebuild it.
-- hirened_project_name: the higher-level project in Hirened that this Project
-- rolls up into. competency_id: the Project's one Competency.

alter table projects
  add column if not exists hirened_project_name text,
  add column if not exists competency_id uuid references competencies(id);
