import type { DirectoryRecord } from "@/lib/directory";
import { dictionaries, type Locale } from "@/lib/i18n";
import type { DirectoryQueryPlan } from "./querySchema";
import { EDGE_KIND } from "./runPlan";

/**
 * One sentence on why a person matched, built from the plan and their public record. It is
 * not written by Claude, so it can't invent a fact, adds no latency, and no student data
 * leaves the app.
 */
export function matchReason(person: DirectoryRecord, plan: DirectoryQueryPlan, locale: Locale) {
  const { reason } = dictionaries[locale].ask;
  const list = new Intl.ListFormat(locale, { type: "conjunction" });
  const clauses: string[] = [];

  if (plan.requiredSkills.length > 0) clauses.push(reason.knows(list.format(plan.requiredSkills)));
  if (plan.openToMentor && person.open_to_mentor) clauses.push(reason.mentor);
  if (plan.relationshipType) {
    const kind = EDGE_KIND[plan.relationshipType];
    const peers = person.relationships.filter((peer) => peer.kind === kind);
    const names = peers.slice(0, 2).map((peer) => peer.first_name);
    clauses.push(reason.edges[plan.relationshipType](list.format(names)));
  }
  // Only faculty or status was asked for, so say what they are good at.
  if (clauses.length === 0 && person.skills.length > 0) {
    clauses.push(reason.knows(list.format(person.skills.slice(0, 2))));
  }

  const subject = reason.subject[person.academic_status](person.faculty_code);
  return reason.sentence(subject, list.format(clauses));
}
