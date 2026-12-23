import type { ClassBlock, Plan, PlanItem, TracedDate, TracedTime } from "./types";
import type { Evidence } from "@/lib/schemas/evidence";

export type SupportingEvidence = { evidence: Evidence; reasons: string[] };

/** Follow only recorded links and traces. Never infer a source from matching dates or course names. */
export function supportingEvidence(plan: Plan, target: PlanItem | ClassBlock): SupportingEvidence[] {
  const found = new Map<string, SupportingEvidence>();
  const visited = new Set<string>();
  const add = (evidence: Evidence | null | undefined, reason: string) => {
    if (!evidence) return;
    const key = JSON.stringify([evidence.source_id, evidence.page, evidence.quote, evidence.bbox]);
    const existing = found.get(key);
    if (existing) {
      if (!existing.reasons.includes(reason)) existing.reasons.push(reason);
    } else found.set(key, { evidence, reasons: [reason] });
  };
  const term = (which: "start" | "end", reason: string) => {
    const date = which === "start" ? plan.term_start.date : plan.term_end.date;
    add(date?.trace.evidence, reason);
  };
  const date = (d: TracedDate | null | undefined, reason: string) => {
    if (!d) return;
    const { trace } = d;
    add(trace.evidence, reason);
    if (trace.rule === "week_of_term" || trace.rule === "first_meeting") term("start", "First day of classes");
    if (trace.rule === "last_meeting") term("end", "Last day of classes");
    if ((trace.rule === "month_day" || trace.rule === "numeric") && trace.inputs.term_start && !/\b\d{4}\b/.test(trace.text))
      term("start", "Term used to determine the year");
    if (trace.inputs.ref) {
      const ref = plan.items.find((item) => item.id === trace.inputs.ref!.item_id);
      if (ref) itemEvidence(ref, `Related item: ${ref.title}`);
    }
  };
  const time = (t: TracedTime | null | undefined) => {
    if (!t) return;
    add(t.trace.evidence, "Time");
    add(t.trace.lecture?.evidence, "Lecture time used for this item");
    if (t.trace.class_id) {
      const cls = plan.classes.find((c) => c.id === t.trace.class_id);
      add(cls?.evidence, "Class time used for this item");
    }
    if (t.trace.item_id) {
      const ref = plan.items.find((item) => item.id === t.trace.item_id);
      if (ref) itemEvidence(ref, `Related item: ${ref.title}`);
    }
  };
  function itemEvidence(item: PlanItem, reason: string) {
    if (visited.has(item.id)) return;
    visited.add(item.id);
    for (const e of item.evidence) add(e, reason);
    date(item.date, "Date");
    time(item.time);
    add(item.tentative?.evidence, "Tentative date notice");
    for (const version of item.conflict?.versions ?? []) add(version.evidence, "Conflicting source");
    const refId = item.depends_on?.item_id;
    if (refId) {
      const ref = plan.items.find((candidate) => candidate.id === refId);
      if (ref) itemEvidence(ref, `Related item: ${ref.title}`);
    }
  }

  if ("meeting_type" in target) {
    add(target.evidence, "Class schedule");
    date(target.first_date, "First meeting");
    date(target.last_date, "Last meeting");
    for (const skip of target.skip_dates) {
      const breakInfo = plan.term_breaks.breaks.find((b) => b.id === skip.break_id);
      if (breakInfo) add(breakInfo.trace.evidence, `${breakInfo.name}: class skipped`);
    }
  } else itemEvidence(target, "Item details");
  return [...found.values()];
}
