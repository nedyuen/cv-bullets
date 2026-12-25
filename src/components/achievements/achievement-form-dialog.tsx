import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MultiSelect } from "@/components/common/multi-select";
import { useToast } from "@/components/ui/toast";
import { useJobTypes, useCompetencies, useTags, useCreateTag } from "@/hooks/useSettings";
import { useProjects } from "@/hooks/useProjects";
import { useSkills, skillLabel } from "@/hooks/useSkills";
import {
  useCreateAchievement,
  useUpdateAchievement,
  useAchievementClassification,
  ACHIEVEMENT_RATINGS,
  type AchievementInput,
} from "@/hooks/useAchievements";
import { useMasterWordingsForAchievement } from "@/hooks/useMasterWordings";
import { useCompoundComponents } from "@/hooks/useCompoundAchievements";
import { AddMasterWordingForm, AddMasterWordingTrigger } from "@/components/achievements/add-master-wording-form";
import { MasterWordingCard } from "@/components/achievements/master-wording-card";
import { Badge } from "@/components/ui/badge";
import type { Achievement, AchievementRating } from "@/types/database";
import { Plus, Pencil } from "lucide-react";

interface AchievementFormDialogProps {
  achievement?: Achievement; // when present, edits in place
  trigger?: React.ReactNode;
}

export function AchievementFormDialog({ achievement, trigger }: AchievementFormDialogProps) {
  const isEdit = !!achievement;
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [significance, setSignificance] = useState("");
  const [feedback, setFeedback] = useState("");
  const [draft, setDraft] = useState("");
  const [notes, setNotes] = useState("");
  const [rating, setRating] = useState<AchievementRating>("low");
  const [ratingRationale, setRatingRationale] = useState("");
  const [competencyIds, setCompetencyIds] = useState<string[]>([]);
  const [skillIds, setSkillIds] = useState<string[]>([]);
  const [jobTypeIds, setJobTypeIds] = useState<string[]>([]);
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [projectIds, setProjectIds] = useState<string[]>([]);
  const [addWordingOpen, setAddWordingOpen] = useState(false);

  const jobTypes = useJobTypes();
  const competencies = useCompetencies();
  const tags = useTags();
  const projects = useProjects();
  const skills = useSkills();
  // Competencies supplied by the selected Skills, shown beside the direct picker.
  const fromSkills = [...new Set((skills.data ?? []).filter((s) => skillIds.includes(s.id)).map((s) => s.competencies?.name).filter(Boolean))];
  const createTag = useCreateTag();
  const classification = useAchievementClassification(isEdit ? achievement!.id : undefined);
  const masterWordings = useMasterWordingsForAchievement(isEdit ? achievement!.id : undefined, true);
  const components = useCompoundComponents(isEdit ? achievement!.id : undefined);
  // A Compound Achievement's Projects are inherited from its components
  // (migration 0004) rather than manually selected, so they can never drift
  // out of sync — see achievement_relevant_projects.
  const isCompound = (components.data?.length ?? 0) > 0;

  const createAchievement = useCreateAchievement();
  const updateAchievement = useUpdateAchievement();

  useEffect(() => {
    if (!open) return;
    setAddWordingOpen(false);
    if (isEdit && achievement) {
      setSubject(achievement.subject);
      setDescription(achievement.description ?? "");
      setSignificance(achievement.significance_impact ?? "");
      setFeedback(achievement.feedback ?? "");
      setDraft(achievement.draft ?? "");
      setNotes(achievement.notes ?? "");
      setRating(achievement.rating);
      setRatingRationale(achievement.rating_rationale ?? "");
    } else {
      setSubject("");
      setDescription("");
      setSignificance("");
      setFeedback("");
      setDraft("");
      setNotes("");
      setRating("low");
      setRatingRationale("");
      setCompetencyIds([]);
      setSkillIds([]);
      setJobTypeIds([]);
      setTagIds([]);
      setProjectIds([]);
    }
  }, [open, isEdit, achievement]);

  useEffect(() => {
    if (isEdit && classification.data) {
      setCompetencyIds(classification.data.competencyIds);
      setSkillIds(classification.data.skillIds);
      setJobTypeIds(classification.data.jobTypeIds);
      setTagIds(classification.data.tagIds);
      setProjectIds(classification.data.projectIds);
    }
  }, [isEdit, classification.data]);

  const submit = async () => {
    if (!subject.trim()) {
      toast({ title: "Subject is required", variant: "destructive" });
      return;
    }
    const input: AchievementInput = {
      subject: subject.trim(),
      description: description.trim() || null,
      significance_impact: significance.trim() || null,
      feedback: feedback.trim() || null,
      draft: draft.trim() || null,
      notes: notes.trim() || null,
      rating,
      rating_rationale: ratingRationale.trim() || null,
      competencyIds,
      skillIds,
      jobTypeIds,
      tagIds,
      // Compound Achievements never store direct Project rows — their
      // Projects are always computed from their components (see isCompound).
      projectIds: isCompound ? [] : projectIds,
    };

    const onSuccess = () => {
      setOpen(false);
      toast({ title: isEdit ? "Achievement updated" : "Achievement created", variant: "success" });
    };
    const onError = (e: Error) => toast({ title: "Couldn't save Achievement", description: e.message, variant: "destructive" });

    if (isEdit) {
      updateAchievement.mutate({ id: achievement!.id, ...input }, { onSuccess, onError });
    } else {
      createAchievement.mutate(input, { onSuccess, onError });
    }
  };

  const isPending = createAchievement.isPending || updateAchievement.isPending;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button size="sm">
            {isEdit ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {isEdit ? "Edit" : "New Achievement"}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Achievement" : "New Achievement"}</DialogTitle>
        </DialogHeader>
        <Tabs defaultValue="details">
          <TabsList>
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="wordings">Master Wordings{isEdit ? ` (${masterWordings.data?.length ?? 0})` : ""}</TabsTrigger>
          </TabsList>

          <TabsContent value="details">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="achievement-subject">Subject</Label>
                <Input id="achievement-subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Enterprise AI Transformation" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="achievement-description">Description</Label>
                <Textarea id="achievement-description" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="Factual explanation of the achievement." />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="achievement-significance">Significance &amp; Impact</Label>
                <Textarea
                  id="achievement-significance"
                  value={significance}
                  onChange={(e) => setSignificance(e.target.value)}
                  rows={3}
                  placeholder="Why is this impressive/significant — scale, financial impact, seniority, novelty..."
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="achievement-feedback">Feedback</Label>
                <Textarea
                  id="achievement-feedback"
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  rows={2}
                  placeholder="Feedback from others on how to present or frame this achievement (e.g. from mentors, panels, stakeholders) — not general career feedback."
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="achievement-draft">Draft</Label>
                <Textarea
                  id="achievement-draft"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  rows={4}
                  placeholder="Scratch pad for draft or backup write-ups that aren't formalised or used yet but are worth keeping."
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="achievement-notes">Notes</Label>
                <Textarea
                  id="achievement-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  placeholder="Anything else worth remembering, for your own reference — no fixed format."
                />
              </div>
              <div className="grid grid-cols-[10rem_1fr] gap-4">
                <div className="space-y-1.5">
                  <Label>Rating</Label>
                  <Select value={rating} onValueChange={(v) => setRating(v as AchievementRating)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {ACHIEVEMENT_RATINGS.map((r) => (
                        <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="achievement-rating-rationale">Rating rationale (optional)</Label>
                  <Input
                    id="achievement-rating-rationale"
                    value={ratingRationale}
                    onChange={(e) => setRatingRationale(e.target.value)}
                    placeholder="Why this rating? High is always recommended for a Workspace."
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Competencies</Label>
                  <MultiSelect
                    options={(competencies.data ?? []).map((c) => ({ value: c.id, label: c.name }))}
                    selected={competencyIds}
                    onChange={setCompetencyIds}
                    placeholder="Select Competencies"
                  />
                  {fromSkills.length > 0 && <p className="text-xs text-muted-foreground">Also from Skills: {fromSkills.join(", ")}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label>Direct Job Types</Label>
                  <MultiSelect
                    options={(jobTypes.data ?? []).map((j) => ({ value: j.id, label: j.name }))}
                    selected={jobTypeIds}
                    onChange={setJobTypeIds}
                    placeholder="Select Job Types"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Skills</Label>
                <MultiSelect
                  options={(skills.data ?? []).map((s) => ({ value: s.id, label: skillLabel(s) }))}
                  selected={skillIds}
                  onChange={setSkillIds}
                  placeholder="Select Skills"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Tags</Label>
                  <MultiSelect
                    options={(tags.data ?? []).map((t) => ({ value: t.id, label: t.name }))}
                    selected={tagIds}
                    onChange={setTagIds}
                    placeholder="Select or create Tags"
                    creatable
                    onCreate={async (label) => {
                      const tag = await createTag.mutateAsync(label);
                      setTagIds((prev) => [...prev, tag.id]);
                    }}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Projects</Label>
                  {isCompound ? (
                    <div className="rounded-md border border-input bg-muted/40 px-3 py-2 space-y-1.5">
                      <div className="flex flex-wrap gap-1">
                        {classification.data?.projectIds.length ? (
                          classification.data.projectIds.map((pid) => {
                            const p = projects.data?.find((proj) => proj.id === pid);
                            return (
                              <Badge key={pid} variant="secondary">
                                {p?.name ?? pid}
                              </Badge>
                            );
                          })
                        ) : (
                          <span className="text-sm text-muted-foreground">
                            No Projects — none of its components are linked to a Project yet.
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">Inherited from this Compound Achievement's components — not directly editable.</p>
                    </div>
                  ) : (
                    <MultiSelect
                      options={(projects.data ?? []).map((p) => ({ value: p.id, label: `${p.name} (${p.career_roles?.title ?? ""})` }))}
                      selected={projectIds}
                      onChange={setProjectIds}
                      placeholder="Select Projects"
                    />
                  )}
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="wordings">
            {!isEdit ? (
              <p className="text-sm text-muted-foreground py-6 text-center">
                Save this Achievement first, then reopen Edit to add Master Wordings.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-end">
                  <AddMasterWordingTrigger open={addWordingOpen} onOpenChange={setAddWordingOpen} />
                </div>
                {addWordingOpen && (
                  <AddMasterWordingForm achievementId={achievement!.id} open={addWordingOpen} onOpenChange={setAddWordingOpen} />
                )}
                <div className="space-y-3">
                  {(masterWordings.data ?? []).map((w) => (
                    <MasterWordingCard key={w.id} wording={w} />
                  ))}
                  {masterWordings.data?.length === 0 && !addWordingOpen && (
                    <p className="text-sm text-muted-foreground">No Master Wordings yet.</p>
                  )}
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
        <DialogFooter>
          <Button onClick={submit} disabled={isPending}>
            {isEdit ? "Save Changes" : "Create Achievement"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
