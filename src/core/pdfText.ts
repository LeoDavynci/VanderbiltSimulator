// Reads the text of a PDF in the browser, so a printed YES schedule never leaves the device. pdf.js is loaded only when a PDF is picked.
import { CONFIG } from "./config";

export interface TextItem { str: string; x: number; y: number }

/** Joins text items into lines, top of the page first and left to right, so a row of the list view reads as one line. */
export function linesOf(items: readonly TextItem[], tolerance: number): string[] {
  const rows: { y: number; items: TextItem[] }[] = [];
  for (const it of [...items].sort((a, b) => b.y - a.y)) {
    const row = rows.find((r) => Math.abs(r.y - it.y) <= tolerance);
    if (row) row.items.push(it); else rows.push({ y: it.y, items: [it] });
  }
  return rows.map((r) => r.items.sort((a, b) => a.x - b.x).map((i) => i.str).join(" ").replace(/\s+/g, " ").trim()).filter(Boolean);
}

/** The text of every page, one line per row. Throws a short message the player can read. */
export async function pdfText(file: File): Promise<string> {
  const K = CONFIG.mySchedule;
  if (file.size > K.maxFileBytes) throw new Error("That file is too big for a schedule.");
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const pdf = await task.promise;
  try {
    const pages: string[] = [];
    for (let p = 1; p <= Math.min(pdf.numPages, K.maxPages); p++) {
      const content = await (await pdf.getPage(p)).getTextContent();
      const items = content.items.flatMap((i) => ("str" in i ? [{ str: i.str, x: i.transform[4] as number, y: i.transform[5] as number }] : []));
      pages.push(linesOf(items, K.lineTolerance).join("\n"));
    }
    return pages.join("\n");
  } finally {
    void task.destroy();
  }
}
