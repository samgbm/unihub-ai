import {
  FACULTY_CODES,
  type FacultyCode,
  UNIVERSITY_CODES,
  type University,
  universityOf,
} from "@/lib/faculties";
import { dictionaries, type Locale } from "@/lib/i18n";
import type { DirectoryQueryPlan } from "./querySchema";

// Matched against accent-folded, lowercase text. English and Spanish share most stems. A
// subject maps to every faculty that teaches it, whichever the university.
const topics: [words: RegExp, faculties: FacultyCode[]][] = [
  [/\b(architect\w*|arquitect\w*|urbanis\w*)\b/, ["FAUA", "ARQ"]],
  [/\bcivil\b/, ["FIC", "ING"]],
  [/\b(cs|computer science|computacion|software|informatic\w*)\b/, ["FIIS", "FC", "ING", "FISI", "FCM"]],
  [/\b(systems engineer\w*|sistemas)\b/, ["FIIS", "ING", "FISI"]],
  [/\bindustrial\b/, ["FIIS", "ING", "FII"]],
  [/\b(electric\w*|electron\w*|telecom\w*)\b/, ["FIEE", "ING", "FIEE-SM"]],
  [/\b(mechanic\w*|mecanic\w*)\b/, ["FIM"]],
  [/\b(mechatronic\w*|mecatronic\w*)\b/, ["FIM", "ING"]],
  [/\b(physics|fisica)\b/, ["FC", "FCF"]],
  [/\b(math\w*|matematica\w*)\b/, ["FC", "FCM"]],
  [/\b(geolog\w*|mining|minas|mineria|metallurg\w*|metalurg\w*)\b/, ["FIGMM", "FIGMMG"]],
  [/\b(petrol\w*|petrochemi\w*|petroquimic\w*)\b/, ["FIP"]],
  [/\b(chemi\w*|quimic\w*)\b/, ["FIQT", "FQIQ"]],
  [/\btextil\w*\b/, ["FIQT"]],
  [/\b(environment\w*|ambiental\w*)\b/, ["FIA", "ING"]],
  [/\b(econom\w*)\b/, ["FIEECS", "ECO", "FCE"]],
  [/\b(statistic\w*|estadistic\w*)\b/, ["FIEECS", "FCM"]],
  [/\b(hospitality|hotel\w*|tourism|turismo|gastronom\w*)\b/, ["HOT"]],
  [/\b(music\w*|theat(er|re)|teatro|performing arts|artes escenicas)\b/, ["ART"]],
  [/\b(medicine|medicina|medical|nursing|enfermeria|nutri[tc]ion\w*)\b(?! veterinaria)/, ["SALUD", "FM"]],
  [/\b(dentist\w*|odontolog\w*)\b/, ["SALUD", "FO"]],
  [/\b(pharmac\w*|farmac\w*|biochemi\w*|bioquimic\w*)\b/, ["SALUD", "FFB"]],
  [/\bveterinar\w*\b/, ["SALUD", "FMV"]],
  [/\b(biolog\w*)\b/, ["SALUD", "FCB"]],
  [/\b(translat\w*|traduc\w*)\b/, ["HUM"]],
  [/\b(literature|literatura|philosoph\w*|filosofia|linguistic\w*|linguistica)\b/, ["FLCH"]],
  [/\b(communications?|comunicacion(es)?|journalis\w*|periodis\w*|advertising|publicidad)\b/, ["COM", "FLCH"]],
  [/\b(law|lawyers?|derecho|abogad\w*)\b/, ["DER", "FDCP"]],
  [/\b(design(ers?)?|diseno|disenador\w*|fashion|moda)\b/, ["DIS"]],
  [/\b(education|educacion|pedagog\w*)\b/, ["EDU", "FE"]],
  [/\b(business|negocios|marketing|administracion)\b/, ["NEG", "FCA"]],
  [/\b(accounting|accountants?|contab\w*|contador\w*)\b/, ["NEG", "FCC"]],
  [/\b(psycholog\w*|psicolog\w*)\b/, ["PSI", "FPSIC"]],
  [/\b(sociolog\w*|anthropolog\w*|antropolog\w*|history|historia)\b/, ["FCCSS"]],
];

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Codes only count in capitals: "com", "uni" and "art" are ordinary words.
const codePattern = (code: string) => new RegExp(`(?<![\\w-])${escapeRegExp(code)}(?![\\w-])`);

const universityWords: Record<University, RegExp> = {
  UNI: codePattern("UNI"),
  UPC: /\bupc\b/i,
  UNMSM: /\b(unmsm|san marcos)\b/i,
};

const ALUMNI = /\b(alum(ni|nus|na|nae)|graduates?(?! students?)|egresad[oa]s?|graduad[oa]s?)\b/;
const ACTIVE = /\b(active|current|activ[oa]s?|actual(es)?)\b/;
const MENTOR = /\bmentor(s|es|a|as|ing|ship|ia|ias)?\b/;
const TEAMMATE = /\b(team ?mates?|hackath?on(s|es)?|equipo)\b/;
const CLUB_PEER = /\bclub(s|es)?\b/;

const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "");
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
  const universities = UNIVERSITY_CODES.filter((code) => universityWords[code].test(text));
  const named = FACULTY_CODES.filter((code) => codePattern(code).test(text));
  text = text.toLowerCase();
  const taught = topics.flatMap(([words, codes]) => (words.test(text) ? codes : []));

  return {
    universities,
    faculties: FACULTY_CODES.filter(
      (code) =>
        named.includes(code) ||
        (taught.includes(code) &&
          (universities.length === 0 || universities.includes(universityOf(code)))),
    ),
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
