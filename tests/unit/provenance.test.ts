import { describe, expect, it } from "vitest";
import sample from "@/lib/demo/sample-week.json";
import { supportingEvidence } from "@/lib/plan/provenance";
import { planFrom } from "@/lib/plan/session";
import type { SourceReading } from "@/lib/plan/types";

const readings = sample.readings as unknown as SourceReading[];
const makePlan = () => planFrom(readings, { zone: sample.zone, answers: [] }).plan;

describe("supporting evidence", () => {
  it("links a class to its schedule, term dates and the specific break behind skipped meetings", () => {
    const plan = makePlan();
    const cls = plan.classes.find((c) => c.course === "MATH141" && c.meeting_type === "discussion")!;
    expect(cls.skip_dates.some((s) => s.date === "2026-11-26")).toBe(true);
    const sources = supportingEvidence(plan, cls);
    expect(sources.some((s) => s.reasons.includes("Class schedule") && s.evidence.source_id === "testudo-schedule.png")).toBe(true);
    expect(sources.some((s) => s.reasons.includes("First day of classes") && /Classes begin/.test(s.evidence.quote))).toBe(true);
    expect(sources.some((s) => s.reasons.includes("Last day of classes") && /Last day/.test(s.evidence.quote))).toBe(true);
    expect(sources.some((s) => s.reasons.some((reason) => /class skipped/.test(reason)) && /Thanksgiving/.test(s.evidence.quote))).toBe(true);
  });

  it("follows a relative date to its related item without adding unrelated breaks", () => {
    const plan = makePlan();
    const item = plan.items.find((i) => i.title === "Exam 2 corrections")!;
    const sources = supportingEvidence(plan, item);
    expect(sources.some((s) => /corrections due one week after Exam 2/.test(s.evidence.quote))).toBe(true);
    expect(sources.some((s) => s.reasons.includes("Related item: Exam 2") && /Exam 2/.test(s.evidence.quote))).toBe(true);
    expect(sources.some((s) => /Thanksgiving/.test(s.evidence.quote))).toBe(false);
  });

  it("identifies a user-provided term date as an answer rather than a source", () => {
    const initial = makePlan();
    const cls = initial.classes[0];
    const answer = { source_id: "answer", page: null, bbox: null, quote: "2026-08-31" };
    const plan = { ...initial, term_start: { ...initial.term_start, date: { ...initial.term_start.date!, trace: { ...initial.term_start.date!.trace, evidence: answer } } } };
    expect(supportingEvidence(plan, cls).find((s) => s.reasons.includes("First day of classes"))?.evidence.source_id).toBe("answer");
  });
});
