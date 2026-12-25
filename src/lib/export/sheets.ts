// Pure sheet builders: rows in, plain tables out. No Supabase or browser APIs.
export type Row = Record<string, any>;
export type Tables = Record<string, Row[]>;
export interface SheetSpec {
  name: string;
  headers: string[];
  rows: unknown[][];
}

const EXCEL_CELL_LIMIT = 32767;
const SHEET_NAME_LIMIT = 31;

// Excel cells hold text, numbers and booleans only, and reject control characters.
export function cellValue(value: unknown, where: string): string | number | boolean | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "number" || typeof value === "boolean") return value;
  const text = (typeof value === "object" ? JSON.stringify(value) : String(value)).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
  // Never truncate silently: a backup that looks complete but isn't is worse than none.
  if (text.length > EXCEL_CELL_LIMIT) throw new Error(`Text in "${where}" is too long for an Excel cell (${text.length} characters).`);
  return text;
}

export function buildBackupSheets(tables: Tables, tableNames: string[], exportedAt: string): SheetSpec[] {
  const sheetName = (t: string) => t.slice(0, SHEET_NAME_LIMIT);
  const info: SheetSpec = {
    name: "_backup_info",
    headers: ["restore_order", "table", "sheet", "rows", "exported_at", "restore_note"],
    rows: tableNames.map((t, i) => [
      i + 1,
      t,
      sheetName(t),
      tables[t].length,
      exportedAt,
      t === "master_wordings" || t === "application_wordings"
        ? "Insert with current_version_id empty, then set it after the versions table is restored."
        : "",
    ]),
  };
  return [
    info,
    ...tableNames.map((t) => {
      const headers = [...new Set(tables[t].flatMap((r) => Object.keys(r)))];
      return { name: sheetName(t), headers, rows: tables[t].map((r) => headers.map((h) => r[h])) };
    }),
  ];
}

export function buildReadableSheets(t: Tables): SheetSpec[] {
  const index = (table: string) => new Map(t[table].map((r) => [r.id as string, r]));
  const companies = index("companies");
  const roles = index("career_roles");
  const projects = index("projects");
  const achievements = index("achievements");
  const jobTypes = index("job_types");
  const competencies = index("competencies");
  const skills = index("skills");
  const tags = index("tags");
  const applications = index("job_applications");
  const workspaces = index("cv_workspaces");

  const group = (table: string, key: string) => {
    const map = new Map<string, Row[]>();
    for (const r of t[table]) map.set(r[key], [...(map.get(r[key]) ?? []), r]);
    return (id: string) => map.get(id) ?? [];
  };
  const list = (values: unknown[]) => [...new Set(values.filter(Boolean) as string[])].join("; ");
  const yesNo = (b: boolean) => (b ? "Yes" : "No");
  const titleCase = (s?: string) => (s ? s[0].toUpperCase() + s.slice(1).replace(/_/g, " ") : "");
  const subject = (id: string) => achievements.get(id)?.subject as string;
  const by = (...keys: ((r: Row) => unknown)[]) => (a: Row, b: Row) => {
    for (const k of keys) {
      const c = String(k(a) ?? "").localeCompare(String(k(b) ?? ""));
      if (c) return c;
    }
    return 0;
  };

  const projectsOf = group("achievement_relevant_projects", "achievement_id");
  const achievementsOfProject = group("achievement_relevant_projects", "project_id");
  const jobTypesOf = group("achievement_relevant_job_types", "achievement_id");
  const competenciesOf = group("achievement_relevant_competencies", "achievement_id");
  const skillsOf = group("achievement_skills", "achievement_id");
  const achievementsOfSkill = group("achievement_skills", "skill_id");
  const tagsOf = group("achievement_tags", "achievement_id");
  const componentsOf = group("compound_achievement_components", "compound_achievement_id");
  const masterVersions = group("master_wording_versions", "master_wording_id");
  const masterJobTypes = group("master_wording_job_types", "master_wording_id");
  const applicationVersions = group("application_wording_versions", "application_wording_id");
  const applicationAchievements = group("application_wording_achievements", "application_wording_id");
  const workspaceCompetencies = group("cv_workspace_competencies", "workspace_id");

  const roleOfProject = (projectId: string) => roles.get(projects.get(projectId)?.career_role_id);
  const companyOfRole = (role?: Row) => companies.get(role?.company_id)?.name as string | undefined;
  const competencyNames = (rows: Row[]) => list(rows.map((r) => competencies.get(r.competency_id)?.name));
  const jobTypeNames = (rows: Row[]) => list(rows.map((r) => jobTypes.get(r.job_type_id)?.name));
  const applicationLabel = (id?: string) => {
    const a = id ? applications.get(id) : undefined;
    return a ? `${a.company_name} — ${a.job_title}` : "";
  };

  const versionsNewestFirst = (rows: Row[]) => [...rows].sort((a, b) => b.version_number - a.version_number);

  return [
    {
      name: "Achievements",
      headers: ["Subject", "Rating", "Rating Rationale", "Status", "Company", "Career Role", "Projects", "Description", "Significance & Impact",
        "Feedback", "Draft", "Notes", "Competencies", "Skills", "Job Types", "Tags", "Combines (Compound)"],
      rows: [...t.achievements].sort(by((a) => a.subject)).map((a) => {
        const projectIds = projectsOf(a.id).map((r) => r.project_id);
        return [
          a.subject, titleCase(a.rating), a.rating_rationale, titleCase(a.status),
          list(projectIds.map((p) => companyOfRole(roleOfProject(p)))),
          list(projectIds.map((p) => roleOfProject(p)?.title)),
          list(projectIds.map((p) => projects.get(p)?.name)),
          a.description, a.significance_impact, a.feedback, a.draft, a.notes,
          competencyNames(competenciesOf(a.id)),
          list(skillsOf(a.id).map((r) => skills.get(r.skill_id)?.name)),
          jobTypeNames(jobTypesOf(a.id)),
          list(tagsOf(a.id).map((r) => tags.get(r.tag_id)?.name)),
          list([...componentsOf(a.id)].sort((x, y) => x.display_order - y.display_order).map((r) => subject(r.component_achievement_id))),
        ];
      }),
    },
    {
      name: "Master Wordings",
      headers: ["Achievement", "Job Types", "Version", "Current", "Wording", "Change Note", "Status"],
      rows: [...t.master_wordings].sort(by((w) => subject(w.achievement_id), (w) => w.created_at)).flatMap((w) =>
        versionsNewestFirst(masterVersions(w.id)).map((v) => [
          subject(w.achievement_id), jobTypeNames(masterJobTypes(w.id)) || "Unclassified", v.version_number,
          yesNo(v.id === w.current_version_id), v.text, v.change_note, titleCase(w.status),
        ]),
      ),
    },
    {
      name: "Application Wordings",
      headers: ["Company", "Job Title", "Date Applied", "Achievements", "Version", "Current", "Wording", "Source Master Wording", "Status"],
      rows: [...t.application_wordings].sort(by((w) => applicationLabel(w.job_application_id), (w) => w.created_at)).flatMap((w) => {
        const app = applications.get(w.job_application_id);
        const source = t.master_wording_versions.find((v) => v.id === w.source_master_wording_version_id);
        return versionsNewestFirst(applicationVersions(w.id)).map((v) => [
          app?.company_name, app?.job_title, app?.date_applied,
          list([...applicationAchievements(w.id)].sort((x, y) => x.display_order - y.display_order).map((r) => subject(r.achievement_id))),
          v.version_number, yesNo(v.id === w.current_version_id), v.text, source?.text, titleCase(w.status),
        ]);
      }),
    },
    {
      name: "Applications",
      headers: ["Company", "Job Title", "Job Type", "Date Applied", "Stage", "Target Salary", "Job Posting URL", "Status"],
      rows: [...t.job_applications].sort(by((a) => a.date_applied, (a) => a.company_name)).reverse().map((a) => [
        a.company_name, a.job_title, jobTypes.get(a.job_type_id)?.name, a.date_applied, titleCase(a.application_stage),
        a.target_salary, a.job_posting_url, titleCase(a.status),
      ]),
    },
    {
      name: "CV Workspaces",
      headers: ["Workspace", "Target Job Type", "Target Competencies", "Application", "Order", "Achievement", "Rating", "Wording", "Status"],
      rows: [...t.cv_workspaces].sort(by((w) => w.name)).flatMap((w) => {
        const head = [w.name, jobTypes.get(w.job_type_id)?.name, competencyNames(workspaceCompetencies(w.id)), applicationLabel(w.job_application_id)];
        const items = t.cv_workspace_achievements.filter((i) => i.workspace_id === w.id).sort((a, b) => a.display_order - b.display_order);
        if (items.length === 0) return [[...head, null, null, null, null, titleCase(w.status)]];
        return items.map((item, n) => [
          ...head, n + 1, subject(item.achievement_id), titleCase(achievements.get(item.achievement_id)?.rating), item.snapshot_text, titleCase(w.status),
        ]);
      }),
    },
    {
      name: "Career",
      headers: ["Company", "Career Role", "Start Date", "End Date", "Description", "Status"],
      rows: [...t.career_roles].sort(by((r) => r.start_date)).reverse().map((r) => [
        companyOfRole(r), r.title, r.start_date, r.end_date, r.description, titleCase(r.status),
      ]),
    },
    {
      name: "Projects",
      headers: ["Project", "Company", "Career Role", "Start Date", "End Date", "Competency", "Hirened Project Name", "Description",
        "Significance & Impact", "Achievements", "Status"],
      rows: [...t.projects].sort(by((p) => p.start_date)).reverse().map((p) => [
        p.name, companyOfRole(roles.get(p.career_role_id)), roles.get(p.career_role_id)?.title, p.start_date, p.end_date,
        competencies.get(p.competency_id)?.name, p.hirened_project_name, p.description, p.significance_impact,
        list(achievementsOfProject(p.id).map((r) => subject(r.achievement_id))), titleCase(p.status),
      ]),
    },
    {
      name: "Skills",
      headers: ["Skill", "Under", "Competency or Job Type", "Achievements"],
      rows: [...t.skills].sort(by((s) => (s.competency_id ? "1" : "2"), (s) => s.name)).map((s) => [
        s.name, s.competency_id ? "Competency" : "Job Type",
        (s.competency_id ? competencies.get(s.competency_id) : jobTypes.get(s.job_type_id))?.name,
        list(achievementsOfSkill(s.id).map((r) => subject(r.achievement_id))),
      ]),
    },
    {
      name: "Settings Lists",
      headers: ["Type", "Name", "Status"],
      rows: [
        ...[...t.job_types].sort(by((r) => r.name)).map((r) => ["Job Type", r.name, titleCase(r.status)]),
        ...[...t.competencies].sort(by((r) => r.name)).map((r) => ["Competency", r.name, titleCase(r.status)]),
        ...[...t.tags].sort(by((r) => r.name)).map((r) => ["Tag", r.name, ""]),
      ],
    },
  ];
}
