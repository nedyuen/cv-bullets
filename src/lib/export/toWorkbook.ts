import { cellValue, type SheetSpec } from "./sheets";

// Converts sheet specs into write-excel-file's multi-sheet input. Every string is
// written as a text cell, so content starting with "=" is never run as a formula.
export function toWorkbook(sheets: SheetSpec[]) {
  return sheets.map(({ name, headers, rows }) => {
    const body = rows.map((row) => row.map((v, i) => cellValue(v, `${name} / ${headers[i]}`)));
    const widths = headers.map((h, i) => Math.min(Math.max(h.length, ...body.map((r) => String(r[i] ?? "").length)) + 2, 60));
    return {
      sheet: name,
      stickyRowsCount: 1,
      columns: widths.map((width) => ({ width })),
      data: [
        // A table with no rows has no column names to report.
        (headers.length ? headers : ["(no records)"]).map((h) => ({ value: h, type: String, fontWeight: "bold" as const })),
        ...body.map((row) =>
          row.map((v) => {
            if (v === null || v === "") return null;
            const base = { wrap: true, alignVertical: "top" as const };
            if (typeof v === "number") return { ...base, value: v, type: Number };
            if (typeof v === "boolean") return { ...base, value: v, type: Boolean };
            return { ...base, value: v, type: String };
          }),
        ),
      ],
    };
  });
}
