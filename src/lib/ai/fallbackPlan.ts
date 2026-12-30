import { FACULTY_CODES, type FacultyCode } from "@/lib/faculties";
import { dictionaries, type Locale } from "@/lib/i18n";
import type { DirectoryQueryPlan } from "./querySchema";

// Matched against accent-folded, lowercase text. English and Spanish share most stems.
const facultyWords: Record<FacultyCode, RegExp> = {
  FAUA: /\b(faua|architect\w*|arquitect\w*|urbanis\w*)\b/,
  FIC: /\b(fic|civil)\b/,
  FIIS: /\b(fiis|cs|computer science|computacion|software|systems engineer\w*|sistemas|industrial)\b/,
  FIEE: /\b(fiee|electric\w*|electron\w*|telecom\w*)\b/,
  FIM: /\b(fim|mechanic\w*|mecanic\w*|mechatronic\w*|mecatronic\w*)\b/,
  FC: /\b(fc|cs|sciences?|ciencias|computacion|software|physics|fisica|math\w*|matematica\w*)\b/,
  FIGMM: /\b(figmm|geolog\w*|mining|minas|mineria|metallurg\w*|metalurg\w*)\b/,
  FIP: /\b(fip|petrol\w*|petrochemi\w*|petroquimic\w*)\b/,
  FIQT: /\b(fiqt|chemi\w*|quimic\w*|textil\w*)\b/,
  FIA: /\b(fia|environment\w*|ambiental\w*)\b/,
  FIEECS: /\b(fieecs|econom\w*|statistic\w*|estadistic\w*)\b/,
};

const ALUMNI = /\b(alum(ni|nus|na|nae)|graduates?(?! students?)|egresad[oa]s?|graduad[oa]s?)\b/;
const ACTIVE = /\b(active|current|activ[oa]s?|actual(es)?)\b/;
const MENTOR = /\bmentor(s|es|a|as|ing|ship|ia|ias)?\b/;
const TEAMMATE = /\b(team ?mates?|hackath?on(s|es)?|equipo)\b/;
const CLUB_PEER = /\bclub(s|es)?\b/;

const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "");
const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Whole-word match. One-letter skills such as "R" must also match case. */
const skillPattern = (skill: string) =>
  new RegExp(
    `(?<![\\p{L}\\p{N}])${escapeRegExp(fold(skill))}(?![\\p{L}\\p{N}+#])`,
    skill.length === 1 ? "u" : "iu",
  );

/** Deterministic stand-in for Claude: same plan shape, from keywords alone. */
export function fallbackPlan(query: string, skills: string[], locale: Locale): DirectoryQueryPlan {
  let text = fold(query);
  const requiredSkills: string[] = [];

  // Longest first, and each match is consumed, so "Textile Chemistry" is one skill and
  // not also a faculty.
  for (const skill of skills.toSorted((a, b) => b.length - a.length)) {
    const pattern = skillPattern(skill);
    if (requiredSkills.length === 8 || !pattern.test(text)) continue;
    requiredSkills.push(skill);
    text = text.replace(pattern, " ");
  }
  text = text.toLowerCase();

  return {
    faculties: FACULTY_CODES.filter((code) => facultyWords[code].test(text)),
    ...(ALUMNI.test(text)
      ? { academicStatus: "ALUMNI" }
      : ACTIVE.test(text) && { academicStatus: "ACTIVE" }),
    ...(MENTOR.test(text) && { openToMentor: true }),
    requiredSkills,
    ...(TEAMMATE.test(text)
      ? { relationshipType: "TEAMMATE" }
      : CLUB_PEER.test(text) && { relationshipType: "CLUB_PEER" }),
    intentSummary: dictionaries[locale].ask.keywordSummary,
  };
}
