import { useState } from "react";
import { ChevronDown, ChevronRight, Pencil } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/common/page-header";
import { StatusBadge } from "@/components/common/status-badge";
import { ArchiveToggleButton } from "@/components/common/archive-toggle-button";
import { ProjectFormDialog } from "@/components/career/project-form-dialog";
import { ProjectAchievementsList } from "@/components/career/project-achievements-list";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useProjects, useProjectAchievementCounts, useUpdateProject, type ProjectWithContext } from "@/hooks/useProjects";

function ProjectField({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <h3 className="text-xs font-medium text-muted-foreground">{label}</h3>
      <p className="text-sm leading-relaxed whitespace-pre-wrap">{value || "—"}</p>
    </div>
  );
}

function ProjectCard({
  project,
  achievementCount,
  includeArchived,
}: {
  project: ProjectWithContext;
  achievementCount: number;
  includeArchived: boolean;
}) {
  const [showAchievements, setShowAchievements] = useState(false);
  const updateProject = useUpdateProject();
  const role = project.career_roles;

  return (
    <Card>
      <CardContent className="p-3.5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-semibold text-foreground">{project.name}</h2>
              {project.competencies && <Badge variant="secondary">{project.competencies.name}</Badge>}
              {project.status === "archived" && <StatusBadge status={project.status} />}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {role ? `${role.title} — ${role.companies?.name} · ` : ""}
              {project.start_date ?? "?"} – {project.end_date ?? "present"}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <ProjectFormDialog
              project={project}
              trigger={
                <Button size="sm" variant="ghost" aria-label="Edit Project">
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
              }
            />
            <ArchiveToggleButton
              status={project.status}
              onToggle={() => updateProject.mutate({ id: project.id, status: project.status === "active" ? "archived" : "active" })}
            />
          </div>
        </div>
        <ProjectField label="Hirened Project Name" value={project.hirened_project_name} />
        <ProjectField label="Description" value={project.description} />
        <ProjectField label="Significance & Impact" value={project.significance_impact} />
        <div>
          <button
            type="button"
            aria-expanded={showAchievements}
            onClick={() => setShowAchievements((o) => !o)}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            {showAchievements ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
            {achievementCount} achievement(s)
          </button>
          {showAchievements && (
            <div className="pl-3 pt-1">
              <ProjectAchievementsList projectId={project.id} includeArchived={includeArchived} />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function ProjectsPage() {
  const [includeArchived, setIncludeArchived] = useState(false);
  const projects = useProjects(includeArchived);
  const counts = useProjectAchievementCounts();

  return (
    <div>
      <PageHeader
        title="Projects"
        description="Work performed within your Career Roles."
        actions={
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Checkbox id="includeArchivedProjects" checked={includeArchived} onCheckedChange={(v) => setIncludeArchived(v === true)} />
              <Label htmlFor="includeArchivedProjects" className="font-normal text-sm">
                Include Archived
              </Label>
            </div>
            <ProjectFormDialog />
          </div>
        }
      />
      <div className="space-y-3">
        {(projects.data ?? []).map((p) => (
          <ProjectCard key={p.id} project={p} achievementCount={counts.data?.get(p.id) ?? 0} includeArchived={includeArchived} />
        ))}
        {projects.data?.length === 0 && <EmptyState title="No Projects yet" description="Add a Project under one of your Career Roles." />}
      </div>
    </div>
  );
}
