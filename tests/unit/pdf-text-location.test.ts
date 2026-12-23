import { describe, expect, it } from "vitest";
import { locatePdfQuote, type PdfTextRun } from "@/lib/images/pdf-text-location";

const first = { x0: 0.1, y0: 0.2, x1: 0.8, y1: 0.25 };
const second = { x0: 0.1, y0: 0.3, x1: 0.8, y1: 0.35 };
const runs: PdfTextRun[] = [
  { text: "Classes begin Monday, August 31, 2026. Week 1 begins then.", bbox: first },
  { text: "No class during Thanksgiving break.", bbox: second },
];

describe("PDF quote locations", () => {
  it("finds a unique quote inside a text line, allowing whitespace differences", () => {
    expect(locatePdfQuote(runs, "Classes begin Monday,  August 31, 2026.")).toEqual(first);
  });
  it("does not guess when a quote appears twice or is not present", () => {
    expect(locatePdfQuote([...runs, { text: runs[0].text, bbox: second }], "Classes begin Monday")).toBeNull();
    expect(locatePdfQuote([{ text: "quiz quiz", bbox: first }], "quiz")).toBeNull();
    expect(locatePdfQuote(runs, "Classes end Friday")).toBeNull();
    expect(locatePdfQuote(undefined, "Classes begin Monday")).toBeNull();
  });
});
