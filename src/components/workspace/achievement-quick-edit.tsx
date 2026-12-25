import { useState } from "react";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MultiSelect } from "@/components/common/multi-select";
import { useToast } from "@/components/ui/toast";
import { useAchievementClassification, useQuickEditAchievement } from "@/hooks/useAchievements";
import { useCompetencies } from "@/hooks/useSettings";
import { useSkills } from "@/hooks/useSkills";
import type { Achievement } from "@/types/database";

// Quick edit of an Achievement's Draft, Notes and Competencies without leaving the
// Workspace. Drafts are null until touched, so the fields track saved data.
export function AchievementQuickEdit({ achievement }: { achievement: Achievement }) {
  const [draftEdit, setDraftEdit] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState<string | null>(null);
  const [competencyDraft, setCompetencyDraft] = useState<string[] | null>(null);
  const classification = useAchievementClassification(achievement.id);
  const competencies = useCompetencies();
  const skills = useSkills();
  const fromSkills = [...new Set((skills.data ?? []).filter((s) => classification.data?.skillIds.includes(s.id)).map((s) => s.competencies?.name).filter(Boolean))];
  const save = useQuickEditAchievement();
  const { toast } = useToast();

  const draft = draftEdit ?? achievement.draft ?? "";
  const notes = notesDraft ?? achievement.notes ?? "";
  const competencyIds = competencyDraft ?? classification.data?.competencyIds ?? [];
  const dirty = draftEdit !== null || notesDraft !== null || competencyDraft !== null;

  const submit = () =>
    save.mutate(
      { id: achievement.id, draft: draft.trim() ? draft : null, notes: notes.trim() ? notes : null, competencyIds },
      {
        onSuccess: () => {
          setDraftEdit(null);
          setNotesDraft(null);
          setCompetencyDraft(null);
          toast({ title: "Achievement updated", variant: "success" });
        },
        onError: (e) => toast({ title: "Couldn't save", description: e.message, variant: "destructive" }),
      },
    );

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label>Draft</Label>
        <Textarea value={draft} onChange={(e) => setDraftEdit(e.target.value)} rows={4} placeholder="Scratch pad for draft or backup write-ups not yet used..." />
      </div>
      <div className="space-y-1.5">
        <Label>Notes</Label>
        <Textarea value={notes} onChange={(e) => setNotesDraft(e.target.value)} rows={4} placeholder="Anything worth remembering about this Achievement..." />
      </div>
      <div className="space-y-1.5">
        <Label>Competencies</Label>
        <MultiSelect
          options={(competencies.data ?? []).map((c) => ({ value: c.id, label: c.name }))}
          selected={competencyIds}
          onChange={setCompetencyDraft}
          placeholder="Select Competencies"
        />
        {fromSkills.length > 0 && <p className="text-xs text-muted-foreground">Also from Skills: {fromSkills.join(", ")}</p>}
      </div>
      <Button size="sm" onClick={submit} disabled={!dirty || save.isPending || classification.isLoading}>
        <Save className="h-3.5 w-3.5" /> Save
      </Button>
    </div>
  );
}
