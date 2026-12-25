import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { Skill } from "@/types/database";

export interface SkillWithParent extends Skill {
  competencies: { id: string; name: string } | null;
  job_types: { id: string; name: string } | null;
}

export function skillLabel(skill: SkillWithParent) {
  return `${skill.name} (${skill.competencies?.name ?? skill.job_types?.name ?? ""})`;
}

export function useSkills() {
  return useQuery({
    queryKey: ["skills"],
    queryFn: async () => {
      const { data, error } = await supabase.from("skills").select("*, competencies(id, name), job_types(id, name)").order("name");
      if (error) throw error;
      return data as unknown as SkillWithParent[];
    },
  });
}

// skill id -> mapped Achievement ids. Keyed under "achievements" so that saving
// an Achievement refreshes it too.
export function useSkillAchievementsMap() {
  return useQuery({
    queryKey: ["achievements", "skillLinks"],
    queryFn: async () => {
      const { data, error } = await supabase.from("achievement_skills").select("achievement_id, skill_id").limit(10000);
      if (error) throw error;
      const map = new Map<string, string[]>();
      for (const r of data ?? []) map.set(r.skill_id, [...(map.get(r.skill_id) ?? []), r.achievement_id]);
      return map;
    },
  });
}

// Skill changes can alter inherited Competencies, which feed Achievement
// filters and Workspace recommendations.
function useInvalidateSkills() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["skills"] });
    qc.invalidateQueries({ queryKey: ["achievements"] });
    qc.invalidateQueries({ queryKey: ["workspaces", "targetMatches"] });
  };
}

export type SkillInput = Pick<Skill, "name" | "competency_id" | "job_type_id">;

export function useSaveSkill() {
  const invalidate = useInvalidateSkills();
  return useMutation({
    mutationFn: async ({ id, ...fields }: SkillInput & { id?: string }) => {
      const { error } = id
        ? await supabase.from("skills").update(fields).eq("id", id)
        : await supabase.from("skills").insert(fields);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

export function useDeleteSkill() {
  const invalidate = useInvalidateSkills();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("skills").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

// Applies only the difference between what the picker showed and what it now
// shows, so links added elsewhere in the meantime aren't wiped.
export function useSetSkillAchievements() {
  const invalidate = useInvalidateSkills();
  return useMutation({
    mutationFn: async ({ skillId, previous, next }: { skillId: string; previous: string[]; next: string[] }) => {
      const added = next.filter((id) => !previous.includes(id));
      const removed = previous.filter((id) => !next.includes(id));
      if (added.length) {
        const { error } = await supabase.from("achievement_skills").upsert(added.map((achievement_id) => ({ achievement_id, skill_id: skillId })));
        if (error) throw error;
      }
      if (removed.length) {
        const { error } = await supabase.from("achievement_skills").delete().eq("skill_id", skillId).in("achievement_id", removed);
        if (error) throw error;
      }
    },
    onSuccess: invalidate,
  });
}
