// Every base table and its primary key (needed for stable paging), listed in an
// order that satisfies foreign keys when rows are re-inserted. A new table MUST
// be added here, or it will silently be missing from the Full backup.
export const BACKUP_TABLES: { name: string; key: string[] }[] = [
  { name: "companies", key: ["id"] },
  { name: "career_roles", key: ["id"] },
  { name: "job_types", key: ["id"] },
  { name: "competencies", key: ["id"] },
  { name: "tags", key: ["id"] },
  { name: "skills", key: ["id"] },
  { name: "projects", key: ["id"] },
  { name: "achievements", key: ["id"] },
  { name: "achievement_projects", key: ["achievement_id", "project_id"] },
  { name: "achievement_job_types", key: ["achievement_id", "job_type_id"] },
  { name: "achievement_competencies", key: ["achievement_id", "competency_id"] },
  { name: "achievement_skills", key: ["achievement_id", "skill_id"] },
  { name: "achievement_tags", key: ["achievement_id", "tag_id"] },
  { name: "compound_achievement_components", key: ["compound_achievement_id", "component_achievement_id"] },
  { name: "master_wordings", key: ["id"] },
  { name: "master_wording_versions", key: ["id"] },
  { name: "master_wording_job_types", key: ["master_wording_id", "job_type_id"] },
  { name: "job_applications", key: ["id"] },
  { name: "application_wordings", key: ["id"] },
  { name: "application_wording_versions", key: ["id"] },
  { name: "application_wording_achievements", key: ["application_wording_id", "achievement_id"] },
  { name: "cv_workspaces", key: ["id"] },
  { name: "cv_workspace_competencies", key: ["workspace_id", "competency_id"] },
  { name: "cv_workspace_achievements", key: ["id"] },
];

// Derived relationships, read by the Readable export instead of re-deriving them.
export const EXPORT_VIEWS: { name: string; key: string[] }[] = [
  { name: "achievement_relevant_projects", key: ["achievement_id", "project_id"] },
  { name: "achievement_relevant_job_types", key: ["achievement_id", "job_type_id", "source"] },
  { name: "achievement_relevant_competencies", key: ["achievement_id", "competency_id", "source"] },
];
