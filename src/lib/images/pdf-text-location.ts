import type { BBox } from "@/lib/schemas/evidence";

/** Bounds of a single horizontal text run, measured on the rendered PDF page. */
export type PdfTextRun = { text: string; bbox: BBox };

/** Locate a quote only when it occurs once in one text run. The box covers that run, not individual glyphs. */
export function locatePdfQuote(runs: readonly PdfTextRun[] | undefined, quote: string): BBox | null {
  const normalize = (text: string) => text.replace(/\s+/g, " ").trim();
  const needle = normalize(quote);
  if (!needle || !runs?.length) return null;
  let found: BBox | null = null;
  let matches = 0;
  for (const run of runs) {
    const text = normalize(run.text);
    let from = 0;
    while (from < text.length) {
      const at = text.indexOf(needle, from);
      if (at < 0) break;
      matches++;
      if (matches > 1) return null;
      found = run.bbox;
      from = at + Math.max(1, needle.length);
    }
  }
  return matches === 1 ? found : null;
}
