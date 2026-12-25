import { Link } from "react-router-dom";
import { StatusBadge, RatingBadge } from "@/components/common/status-badge";
import { useAchievements } from "@/hooks/useAchievements";

export function ProjectAchievementsList({ projectId, includeArchived }: { projectId: string; includeArchived: boolean }) {
  const achievements = useAchievements({ projectIds: [projectId], includeArchived });

  if (achievements.isLoading) {
    return <p className="text-sm text-muted-foreground px-2 py-1.5">Loading…</p>;
  }
  if ((achievements.data ?? []).length === 0) {
    return <p className="text-sm text-muted-foreground px-2 py-1.5">No Achievements linked yet.</p>;
  }
  return (
    <div className="space-y-1">
      {achievements.data!.map((a) => (
        <Link
          key={a.id}
          to={`/achievements/${a.id}`}
          className="flex items-start gap-2 rounded px-2 py-1.5 text-sm hover:bg-accent"
        >
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-medium text-foreground">{a.subject}</span>
              {a.rating !== "low" && <RatingBadge rating={a.rating} />}
              {a.status === "archived" && <StatusBadge status={a.status} />}
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
