import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { useCompetencies, useJobTypes } from "@/hooks/useSettings";
import { useSaveSkill, type SkillWithParent } from "@/hooks/useSkills";

interface SkillFormDialogProps {
  skill?: SkillWithParent; // when present, edits in place
  defaultParent?: string; // "competency:<id>" or "job_type:<id>"
  trigger: React.ReactNode;
}

export function SkillFormDialog({ skill, defaultParent, trigger }: SkillFormDialogProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [parent, setParent] = useState("");
  const competencies = useCompetencies(true);
  const jobTypes = useJobTypes(true);
  const save = useSaveSkill();
  const { toast } = useToast();

  useEffect(() => {
    if (!open) return;
    setName(skill?.name ?? "");
    if (skill) setParent(skill.competency_id ? `competency:${skill.competency_id}` : `job_type:${skill.job_type_id}`);
    else setParent(defaultParent ?? "");
  }, [open, skill, defaultParent]);

  // Active parents, plus the current one if it has since been archived.
  const parents = [
    ...(competencies.data ?? []).map((c) => ({ value: `competency:${c.id}`, label: `Competency: ${c.name}`, status: c.status })),
    ...(jobTypes.data ?? []).map((j) => ({ value: `job_type:${j.id}`, label: `Job Type: ${j.name}`, status: j.status })),
  ].filter((p) => p.status === "active" || p.value === parent);

  const submit = () => {
    if (!name.trim() || !parent) return;
    const [kind, id] = parent.split(":");
    save.mutate(
      {
        id: skill?.id,
        name: name.trim(),
        competency_id: kind === "competency" ? id : null,
        job_type_id: kind === "job_type" ? id : null,
      },
      {
        onSuccess: () => {
          setOpen(false);
          toast({ title: skill ? "Skill updated" : "Skill added", variant: "success" });
        },
        onError: (e) => toast({ title: "Couldn't save Skill", description: e.message, variant: "destructive" }),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{skill ? "Edit Skill" : "New Skill"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="skill-name">Name</Label>
            <Input
              id="skill-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submit()}
              placeholder="e.g. Data Visualisation, Create transformation roadmap"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Under</Label>
            <Select value={parent} onValueChange={setParent}>
              <SelectTrigger>
                <SelectValue placeholder="Select a Competency or Job Type" />
              </SelectTrigger>
              <SelectContent>
                {parents.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button onClick={submit} disabled={save.isPending || !name.trim() || !parent}>
            {skill ? "Save Changes" : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
