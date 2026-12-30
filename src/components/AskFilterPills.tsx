"use client";

import { FALLBACK_MODEL, hasFilters } from "@/lib/ai/plan";
import type { AskAnswer } from "@/lib/ai/querySchema";
import { useLocale } from "./locale-provider";

const pill = "flex h-7 items-center gap-1 rounded-full px-3 text-xs whitespace-nowrap";

/** Shows exactly which filters ran, who extracted them, and how long the answer took. */
export function AskFilterPills({ answer }: { answer: AskAnswer }) {
  const { t } = useLocale();
  const { plan, model, latencyMs } = answer;
  const { pills } = t.ask;

  const filters: [label: string, value: string][] = [
    ...plan.universities.map((code): [string, string] => [pills.university, code]),
    ...plan.faculties.map((code): [string, string] => [pills.faculty, code]),
    ...plan.requiredSkills.map((skill): [string, string] => [pills.skill, skill]),
  ];
  if (plan.academicStatus) filters.push([pills.status, t.filters[plan.academicStatus]]);
  if (plan.openToMentor !== undefined) {
    filters.push([pills.mentor, plan.openToMentor ? t.ask.yes : t.ask.no]);
  }
  if (plan.relationshipType) {
    filters.push([pills.connection, t.profile.kinds[plan.relationshipType]]);
  }

  return (
    <>
      <ul className="flex flex-wrap gap-2">
        {filters.map(([label, value]) => (
          <li key={`${label}-${value}`} className={`${pill} bg-accent/10`}>
            {label}: <span className="font-semibold">{value}</span>
          </li>
        ))}
        <li className={`${pill} border border-line text-muted`}>
          {model === FALLBACK_MODEL ? t.ask.keywords : "Claude Haiku"}
        </li>
        <li className={`${pill} border border-line text-muted tabular-nums`}>
          {Math.round(latencyMs)}ms
        </li>
      </ul>
      <p className="mt-2 text-sm text-pretty text-muted">
        {hasFilters(plan) ? plan.intentSummary : t.ask.noFilters}
      </p>
    </>
  );
}
