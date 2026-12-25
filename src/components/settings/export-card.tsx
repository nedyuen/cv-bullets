import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { downloadExport } from "@/lib/export/download";

const EXPORTS = [
  {
    kind: "readable",
    title: "Readable export",
    description: "Your content as you see it in the app, with names and text instead of IDs. For reading and keeping offline.",
  },
  {
    kind: "backup",
    title: "Full backup",
    description: "Every database table with record IDs and timestamps. Keep this to rebuild your data if anything is lost.",
  },
] as const;

export function ExportCard() {
  const [busy, setBusy] = useState<string | null>(null);
  const { toast } = useToast();

  const run = async (kind: "backup" | "readable") => {
    setBusy(kind);
    try {
      await downloadExport(kind);
      toast({ title: "Export downloaded", variant: "success" });
    } catch (e) {
      toast({ title: "Export failed", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card>
      <CardContent className="pt-4 space-y-4">
        {EXPORTS.map((x) => (
          <div key={x.kind} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-md border p-3">
            <div>
              <p className="text-sm font-medium">{x.title}</p>
              <p className="text-sm text-muted-foreground">{x.description}</p>
            </div>
            <Button size="sm" variant="outline" className="shrink-0" disabled={busy !== null} onClick={() => run(x.kind)}>
              <Download className="h-4 w-4" />
              {busy === x.kind ? "Preparing…" : "Download Excel"}
            </Button>
          </div>
        ))}
        <p className="text-xs text-muted-foreground">Both files contain all your career data, including archived records, so keep them somewhere private.</p>
      </CardContent>
    </Card>
  );
}
