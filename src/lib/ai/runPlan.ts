import { DIRECTORY_COLUMNS, parseDirectoryRows } from "@/lib/directory";
import type { createClient } from "@/lib/supabase/server";
import { hasFilters } from "./plan";
import type { DirectoryQueryPlan } from "./querySchema";

type Supabase = Awaited<ReturnType<typeof createClient>>;

const SKILLS_TTL_MS = 5 * 60_000;
let cachedSkills: { skills: string[]; expires: number } | undefined;

// People write their own skills, so the list has no natural limit and Claude reads all of it.
const MAX_SKILLS = 150;

/** The most common skills in the directory, kept briefly so most searches skip this round trip. */
export async function loadSkills(supabase: Supabase): Promise<string[]> {
  if (cachedSkills && cachedSkills.expires > Date.now()) return cachedSkills.skills;

  const { data, error } = await supabase.from("v_directory_masked").select("skills");
  if (error) throw new Error(`${error.code}: ${error.message}`);

  const counts = new Map<string, number>();
  for (const skill of data.flatMap((row) => row.skills ?? [])) {
    counts.set(skill, (counts.get(skill) ?? 0) + 1);
  }
  const skills = [...counts.keys()]
    .sort((a, b) => counts.get(b)! - counts.get(a)! || a.localeCompare(b))
    .slice(0, MAX_SKILLS);
  if (skills.length > 0) cachedSkills = { skills, expires: Date.now() + SKILLS_TTL_MS };
  return skills;
}

const foldCase = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Rewrites skills to the directory's spelling, because the array filter is case-sensitive. */
export function matchSkillSpelling(plan: DirectoryQueryPlan, skills: string[]): DirectoryQueryPlan {
  const known = new Map(skills.map((skill) => [foldCase(skill), skill]));
  const requiredSkills = plan.requiredSkills.map((skill) => known.get(foldCase(skill)) ?? skill);
  return { ...plan, requiredSkills: [...new Set(requiredSkills)] };
}

/**
 * `kind` in the view says what the peer is to this person, so someone who mentors others
 * holds MENTEE edges.
 */
export const EDGE_KIND = { MENTOR: "MENTEE", TEAMMATE: "TEAMMATE", CLUB_PEER: "CLUB_PEER" } as const;

// supabase-js joins array values without quoting them, so a comma or brace in a skill would
// change the filter. JSON string escapes are also valid inside a Postgres array literal.
const arrayLiteral = (values: string[]) =>
  `{${values.map((value) => JSON.stringify(value)).join(",")}}`;

/**
 * Runs a plan as a parameterized query on the masked view. Relationship filters use the
 * view's `relationships` column, which is built from person_relationship: the table itself
 * is not readable with the public key.
 */
export async function runPlan(supabase: Supabase, plan: DirectoryQueryPlan) {
  if (!hasFilters(plan)) return [];

  let query = supabase.from("v_directory_masked").select(DIRECTORY_COLUMNS);
  if (plan.universities.length > 0) query = query.in("university_code", plan.universities);
  if (plan.faculties.length > 0) query = query.in("faculty_code", plan.faculties);
  if (plan.academicStatus) query = query.eq("academic_status", plan.academicStatus);
  if (plan.openToMentor !== undefined) query = query.eq("open_to_mentor", plan.openToMentor);
  if (plan.requiredSkills.length > 0) {
    query = query.contains("skills", arrayLiteral(plan.requiredSkills));
  }
  if (plan.relationshipType) {
    const edge = [{ kind: EDGE_KIND[plan.relationshipType] }];
    query = query.contains("relationships", JSON.stringify(edge));
  }

  const { data, error } = await query
    .order("is_featured", { ascending: false })
    .order("last_name")
    .order("person_id");
  if (error) throw new Error(`${error.code}: ${error.message}`);
  return parseDirectoryRows(data);
}
