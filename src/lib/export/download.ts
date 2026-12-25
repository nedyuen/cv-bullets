import { supabase } from "@/lib/supabase";
import { BACKUP_TABLES, EXPORT_VIEWS } from "./tables";
import { buildBackupSheets, buildReadableSheets, type Row, type Tables } from "./sheets";
import { toWorkbook } from "./toWorkbook";

// Supabase caps the rows returned per request, so page until a page comes back empty.
async function fetchAll({ name, key }: { name: string; key: string[] }): Promise<Row[]> {
  const rows: Row[] = [];
  for (;;) {
    let query = supabase.from(name).select("*");
    for (const column of key) query = query.order(column);
    const { data, error } = await query.range(rows.length, rows.length + 999);
    // Any failure aborts the whole export: a partial file must never be saved.
    if (error) throw new Error(`Couldn't read ${name}: ${error.message}`);
    if (!data?.length) return rows;
    rows.push(...data);
  }
}

async function fetchTables(sources: { name: string; key: string[] }[]): Promise<Tables> {
  // With no session, row level security returns empty tables instead of an error.
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error("You're signed out. Sign in again and retry.");
  return Object.fromEntries(await Promise.all(sources.map(async (s) => [s.name, await fetchAll(s)])));
}

export async function downloadExport(kind: "backup" | "readable") {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}${pad(now.getMinutes())}`;

  const sheets =
    kind === "backup"
      ? buildBackupSheets(await fetchTables(BACKUP_TABLES), BACKUP_TABLES.map((t) => t.name), now.toISOString())
      : buildReadableSheets(await fetchTables([...BACKUP_TABLES, ...EXPORT_VIEWS]));

  // Loaded on demand so the Excel library isn't part of the initial page load.
  const { default: writeExcelFile } = await import("write-excel-file/browser");
  await writeExcelFile(toWorkbook(sheets)).toFile(`BMS ${kind === "backup" ? "full backup" : "readable export"} ${stamp}.xlsx`);
}
