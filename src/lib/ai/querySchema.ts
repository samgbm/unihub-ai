import { z } from "zod";
import type { DirectoryRecord } from "@/lib/directory";
import { FACULTY_CODES, UNIVERSITY_CODES } from "@/lib/faculties";

const universities = z.array(z.enum(UNIVERSITY_CODES)).max(UNIVERSITY_CODES.length);
const faculties = z.array(z.enum(FACULTY_CODES)).max(FACULTY_CODES.length);
const academicStatus = z.enum(["ACTIVE", "ALUMNI"]);
const requiredSkills = z.array(z.string().trim().min(1).max(40)).max(8);
const relationshipType = z.enum(["MENTOR", "TEAMMATE", "CLUB_PEER"]);
const intentSummary = z.string().trim().min(1).max(300);

/** Everything a question can turn into. The database only ever sees these typed values. */
export const directoryQueryPlanSchema = z.strictObject({
  universities,
  faculties,
  academicStatus: academicStatus.optional(),
  openToMentor: z.boolean().optional(),
  requiredSkills,
  relationshipType: relationshipType.optional(),
  intentSummary,
});
export type DirectoryQueryPlan = z.infer<typeof directoryQueryPlanSchema>;

/**
 * The shape Claude fills in. Every key is required and nullable: with optional keys Haiku
 * tends to skip a filter the question did ask for.
 */
export const planOutputSchema = z.strictObject({
  universities,
  faculties,
  academicStatus: academicStatus.nullable(),
  openToMentor: z.boolean().nullable(),
  requiredSkills,
  relationshipType: relationshipType.nullable(),
  intentSummary,
});

/** Validates Claude's raw JSON text. Throws on malformed JSON or any schema violation. */
export function parsePlanOutput(text: string): DirectoryQueryPlan {
  const output = planOutputSchema.parse(JSON.parse(text));
  return directoryQueryPlanSchema.parse(
    Object.fromEntries(Object.entries(output).filter(([, value]) => value !== null)),
  );
}

export const askRequestSchema = z.object({ query: z.string().trim().min(1).max(200) });

export type DirectoryMatch = DirectoryRecord & { matchReason: string };

/** Successful body of POST /api/ai-search. */
export type AskAnswer = {
  plan: DirectoryQueryPlan;
  results: DirectoryMatch[];
  latencyMs: number;
  /** Time spent turning the question into a plan, out of `latencyMs`. */
  planMs: number;
  model: string;
};
