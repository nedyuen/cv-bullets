import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useCareerRoles } from "@/hooks/useCareerRoles";
import { useCreateProject, useUpdateProject, type ProjectWithContext } from "@/hooks/useProjects";
import { useCompetencies } from "@/hooks/useSettings";
import { useToast } from "@/components/ui/toast";
import { Plus, Pencil } from "lucide-react";

// Radix Select items can't have an empty value, so "no Competency" needs a sentinel.
const NO_COMPETENCY = "none";

interface ProjectFormDialogProps {
  defaultCareerRoleId?: string;
  project?: ProjectWithContext; // when present, edits in place
  trigger?: React.ReactNode;
}

export function ProjectFormDialog({ defaultCareerRoleId, project, trigger }: ProjectFormDialogProps) {
  const isEdit = !!project;
  const [open, setOpen] = useState(false);
  const [careerRoleId, setCareerRoleId] = useState(defaultCareerRoleId ?? "");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [significance, setSignificance] = useState("");
  const [hirenedName, setHirenedName] = useState("");
  const [competencyId, setCompetencyId] = useState(NO_COMPETENCY);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const careerRoles = useCareerRoles();
  // Archived ones are fetched too, so a Project keeps showing its current
  // Competency after that Competency is archived.
  const competencies = useCompetencies(true);
  const competencyOptions = (competencies.data ?? []).filter((c) => c.status === "active" || c.id === project?.competency_id);
  const create = useCreateProject();
  const update = useUpdateProject();
  const { toast } = useToast();

  useEffect(() => {
    if (!open) return;
    if (isEdit && project) {
      setCareerRoleId(project.career_role_id);
      setName(project.name);
      setDescription(project.description ?? "");
      setSignificance(project.significance_impact ?? "");
      setHirenedName(project.hirened_project_name ?? "");
      setCompetencyId(project.competency_id ?? NO_COMPETENCY);
      setStartDate(project.start_date ?? "");
      setEndDate(project.end_date ?? "");
    } else {
      setCareerRoleId(defaultCareerRoleId ?? "");
      setName("");
      setDescription("");
      setSignificance("");
      setHirenedName("");
      setCompetencyId(NO_COMPETENCY);
      setStartDate("");
      setEndDate("");
    }
  }, [open, isEdit, project, defaultCareerRoleId]);

  const submit = () => {
    if (!careerRoleId || !name.trim()) return;
    const fields = {
      career_role_id: careerRoleId,
      name: name.trim(),
      description: description.trim() || null,
      significance_impact: significance.trim() || null,
      hirened_project_name: hirenedName.trim() || null,
      competency_id: competencyId === NO_COMPETENCY ? null : competencyId,
      start_date: startDate || null,
      end_date: endDate || null,
    };
    const onSuccess = () => {
      setOpen(false);
      toast({ title: isEdit ? "Project updated" : "Project added", variant: "success" });
    };
    const onError = (e: Error) => toast({ title: "Couldn't save Project", description: e.message, variant: "destructive" });

    if (isEdit) {
      update.mutate({ id: project!.id, ...fields }, { onSuccess, onError });
    } else {
      create.mutate(fields, { onSuccess, onError });
    }
  };

  const isPending = create.isPending || update.isPending;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button size="sm">
            {isEdit ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {isEdit ? "Edit" : "Project"}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Project" : "New Project"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Career Role</Label>
            <Select value={careerRoleId} onValueChange={setCareerRoleId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a career role" />
              </SelectTrigger>
              <SelectContent>
                {(careerRoles.data ?? []).map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.title} — {r.companies?.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="project-name">Name</Label>
            <Input id="project-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Enterprise AI Transformation" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="project-hirened">Hirened Project Name</Label>
            <Input id="project-hirened" value={hirenedName} onChange={(e) => setHirenedName(e.target.value)} placeholder="Higher-level project shown in Hirened" />
          </div>
          <div className="space-y-1.5">
            <Label>Competency</Label>
            <Select value={competencyId} onValueChange={setCompetencyId}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_COMPETENCY}>None</SelectItem>
                {competencyOptions.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="project-start">Start Date</Label>
              <Input id="project-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="project-end">End Date</Label>
              <Input id="project-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="project-description">Description</Label>
            <Textarea id="project-description" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="project-significance">Significance &amp; Impact</Label>
            <Textarea id="project-significance" value={significance} onChange={(e) => setSignificance(e.target.value)} rows={3} />
          </div>
        </div>
        <DialogFooter>
          <Button onClick={submit} disabled={isPending}>
            {isEdit ? "Save Changes" : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
