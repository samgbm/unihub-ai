import type { CSSProperties } from "react";
import type { Locale } from "./i18n";

export const FACULTY_CODES = [
  "FAUA", "FIC", "FIIS", "FIEE", "FIM", "FC", "FIGMM", "FIP", "FIQT", "FIA", "FIEECS",
] as const;
export type FacultyCode = (typeof FACULTY_CODES)[number];

/** Static so the sidebar renders at full height before any data arrives. */
export const facultyNames: Record<FacultyCode, Record<Locale, string>> = {
  FAUA: { en: "Architecture, Urbanism and Arts", es: "Arquitectura, Urbanismo y Artes" },
  FIC: { en: "Civil Engineering", es: "Ingeniería Civil" },
  FIIS: { en: "Industrial and Systems Engineering", es: "Ingeniería Industrial y de Sistemas" },
  FIEE: { en: "Electrical and Electronic Engineering", es: "Ingeniería Eléctrica y Electrónica" },
  FIM: { en: "Mechanical Engineering", es: "Ingeniería Mecánica" },
  FC: { en: "Sciences", es: "Ciencias" },
  FIGMM: { en: "Geological, Mining and Metallurgical Engineering", es: "Ingeniería Geológica, Minera y Metalúrgica" },
  FIP: { en: "Petroleum and Petrochemical Engineering", es: "Ingeniería de Petróleo y Petroquímica" },
  FIQT: { en: "Chemical and Textile Engineering", es: "Ingeniería Química y Textil" },
  FIA: { en: "Environmental Engineering", es: "Ingeniería Ambiental" },
  FIEECS: { en: "Economic, Statistical and Social Engineering", es: "Ingeniería Económica, Estadística y Social" },
};

const isFacultyCode = (code: string): code is FacultyCode => code in facultyNames;

/** `fallback` covers a faculty that exists in the database but not in this list yet. */
export const facultyName = (code: string, locale: Locale, fallback = code) =>
  isFacultyCode(code) ? facultyNames[code][locale] : fallback;

/** Each faculty keeps one hue everywhere. Read by the *-faculty utilities in globals.css. */
export function facultyHue(code: string): CSSProperties & Record<"--hue", number> {
  const index = FACULTY_CODES.findIndex((candidate) => candidate === code);
  return { "--hue": Math.round((Math.max(index, 0) * 360) / FACULTY_CODES.length + 25) % 360 };
}
