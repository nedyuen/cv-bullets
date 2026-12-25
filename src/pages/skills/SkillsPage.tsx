import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/common/page-header";
import { RatingBadge, StatusBadge } from "@/components/common/status-badge";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { MultiSelect } from "@/components/common/multi-select";
import { SkillFormDialog } from "@/components/skills/skill-form-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { useAchievements } from "@/hooks/useAchievements";
import { useCompetencies, useJobTypes } from "@/hooks/useSettings";
import { useDeleteSkill, useSetSkillAchievements, useSkillAchievementsMap, useSkills, type SkillWithParent } from "@/hooks/useSkills";
import type { Achievement, Status } from "@/types/database";

function SkillRow({ skill, linkedIds, achievements }: { skill: SkillWithParent; linkedIds: string[]; achievements: Achievement[] }) {
  const [open, setOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const setLinks = useSetSkillAchievements();
  const remove = useDeleteSkill();
  const { toast } = useToast();
  // Archived Achievements aren't in `achievements`, so they're neither listed nor counted.
  const linked = achievements.filter((a) => linkedIds.includes(a.id));

  return (
    <div className="rounded border">
      <div className="flex items-center justify-between gap-2 px-2 py-1.5">
        <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex flex-1 min-w-0 items-center gap-2 text-left text-sm">
          {open ? <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" /> : <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />}
          <span>{skill.name}</span>
        </button>
        <div className="flex items-center gap-1.5 shrink-0">
          {linked.length === 0 ? (
            <Badge variant="warning">No achievements</Badge>
          ) : (
            <span className="text-xs text-muted-foreground">{linked.length} achievement(s)</span>
          )}
          <SkillFormDialog
            skill={skill}
            trigger={
              <Button size="sm" variant="ghost" aria-label="Edit Skill">
                <Pencil className="h-3.5 w-3.5" />
              </Button>
            }
          />
          <Button size="sm" variant="ghost" aria-label="Delete Skill" onClick={() => setConfirmOpen(true)}>
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
      {open && (
        <div className="space-y-2 px-2 pb-2 pl-7">
          {linked.map((a) => (
            <Link key={a.id} to={`/achievements/${a.id}`} className="flex items-center gap-2 flex-wrap rounded px-2 py-1 text-sm hover:bg-accent">
              <span className="font-medium">{a.subject}</span>
              {a.rating !== "low" && <RatingBadge rating={a.rating} />}
            </Link>
          ))}
          <MultiSelect
            className="max-w-md"
            hideSelected
            options={achievements.map((a) => ({ value: a.id, label: a.subject }))}
            selected={linkedIds}
            onChange={(next) =>
              setLinks.mutate(
                { skillId: skill.id, previous: linkedIds, next },
                { onError: (e) => toast({ title: "Couldn't update Achievements", description: e.message, variant: "destructive" }) },
              )
            }
            placeholder="Add or remove Achievements"
          />
        </div>
      )}
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Delete "${skill.name}"?`}
        description={`This permanently deletes the Skill and its ${linkedIds.length} Achievement link(s). The Achievements themselves are not affected.`}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={() =>
          remove.mutate(skill.id, { onError: (e) => toast({ title: "Couldn't delete Skill", description: e.message, variant: "destructive" }) })
        }
      />
    </div>
  );
}

function ParentList({ kind }: { kind: "competency" | "job_type" }) {
  const competencies = useCompetencies(true);
  const jobTypes = useJobTypes(true);
  const skills = useSkills();
  const links = useSkillAchievementsMap();
  const achievements = useAchievements();

  const parents: { id: string; name: string; status: Status }[] = (kind === "competency" ? competencies.data : jobTypes.data) ?? [];
  const groups = parents
    .map((parent) => ({
      parent,
      skills: (skills.data ?? []).filter((s) => (kind === "competency" ? s.competency_id : s.job_type_id) === parent.id),
    }))
    // Archived parents stay visible only while they still have Skills.
    .filter((g) => g.parent.status === "active" || g.skills.length > 0);

  const error = skills.error ?? links.error ?? achievements.error;
  if (error) return <EmptyState title="Couldn't load Skills" description={error.message} />;
  if (!skills.data || !links.data || !achievements.data) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (groups.length === 0) {
    return <EmptyState title={kind === "competency" ? "No Competencies yet" : "No Job Types yet"} description="Create them in Settings first." />;
  }

  return (
    <div className="space-y-3">
      {groups.map(({ parent, skills: children }) => (
        <Card key={parent.id}>
          <CardContent className="p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-foreground">{parent.name}</h2>
                {parent.status === "archived" && <StatusBadge status={parent.status} />}
              </div>
              {parent.status === "active" && (
                <SkillFormDialog
                  defaultParent={`${kind}:${parent.id}`}
                  trigger={
                    <Button size="sm" variant="ghost">
                      <Plus className="h-3.5 w-3.5" /> Skill
                    </Button>
                  }
                />
              )}
            </div>
            {children.map((s) => (
              <SkillRow key={s.id} skill={s} linkedIds={links.data.get(s.id) ?? []} achievements={achievements.data} />
            ))}
            {children.length === 0 && <p className="text-sm text-muted-foreground">No Skills yet.</p>}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function SkillsPage() {
  return (
    <div>
      <PageHeader
        title="Skills"
        description="Granular skills and typical responsibilities, and the Achievements that demonstrate them."
        actions={
          <SkillFormDialog
            trigger={
              <Button size="sm">
                <Plus className="h-4 w-4" /> Skill
              </Button>
            }
          />
        }
      />
      <Tabs defaultValue="competency">
        <TabsList>
          <TabsTrigger value="competency">By Competency</TabsTrigger>
          <TabsTrigger value="job_type">By Job Type</TabsTrigger>
        </TabsList>
        <TabsContent value="competency">
          <ParentList kind="competency" />
        </TabsContent>
        <TabsContent value="job_type">
          <ParentList kind="job_type" />
        </TabsContent>
      </Tabs>
    </div>
  );
}
