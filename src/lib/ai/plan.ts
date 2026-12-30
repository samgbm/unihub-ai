// Kept apart from querySchema.ts so the browser bundle doesn't include Zod.
import type { DirectoryQueryPlan } from "./querySchema";

/** Reported as `model` when the keyword parser answered instead of Claude. */
export const FALLBACK_MODEL = "keyword-fallback";

/** False when nothing in the question maps to a filter, so there is nothing to look up. */
export const hasFilters = (plan: DirectoryQueryPlan) =>
  plan.universities.length > 0 ||
  plan.faculties.length > 0 ||
  plan.requiredSkills.length > 0 ||
  plan.academicStatus !== undefined ||
  plan.openToMentor !== undefined ||
  plan.relationshipType !== undefined;
