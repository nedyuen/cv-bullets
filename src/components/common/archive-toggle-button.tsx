import { Archive, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Status } from "@/types/database";

export function ArchiveToggleButton({ status, onToggle }: { status: Status; onToggle: () => void }) {
  return (
    <Button
      size="sm"
      variant="ghost"
      aria-label={status === "active" ? "Archive" : "Restore"}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
    >
      {status === "active" ? <Archive className="h-3.5 w-3.5" /> : <RotateCcw className="h-3.5 w-3.5" />}
    </Button>
  );
}
