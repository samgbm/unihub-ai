import type { CSSProperties } from "react";
import type { Locale } from "./i18n";

/** Mirrors the university table. Only these email domains can sign in. */
export const UNIVERSITIES = {
  UNI: { name: "Universidad Nacional de Ingeniería", domain: "uni.pe" },
  UPC: { name: "Universidad Peruana de Ciencias Aplicadas", domain: "upc.edu.pe" },
  UNMSM: { name: "Universidad Nacional Mayor de San Marcos", domain: "unmsm.edu.pe" },
} as const;
export type University = keyof typeof UNIVERSITIES;
export const UNIVERSITY_CODES = Object.keys(UNIVERSITIES) as [University, ...University[]];

/** Static so the sidebar renders at full height before any data arrives. */
const names = {
  UNI: {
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
  },
  UPC: {
    HOT: { en: "Hospitality and Tourism Management", es: "Administración en Hotelería y Turismo" },
    ARQ: { en: "Architecture", es: "Arquitectura" },
    ART: { en: "Contemporary Arts", es: "Artes Contemporáneas" },
    SALUD: { en: "Health Sciences", es: "Ciencias de la Salud" },
    HUM: { en: "Human Sciences", es: "Ciencias Humanas" },
    COM: { en: "Communications", es: "Comunicaciones" },
    DER: { en: "Law", es: "Derecho" },
    DIS: { en: "Design", es: "Diseño" },
    ECO: { en: "Economics", es: "Economía" },
    EDU: { en: "Education", es: "Educación" },
    ING: { en: "Engineering", es: "Ingeniería" },
    NEG: { en: "Business", es: "Negocios" },
    PSI: { en: "Psychology", es: "Psicología" },
  },
  UNMSM: {
    FM: { en: "Medicine", es: "Medicina" },
    FDCP: { en: "Law and Political Science", es: "Derecho y Ciencia Política" },
    FLCH: { en: "Letters and Human Sciences", es: "Letras y Ciencias Humanas" },
    FFB: { en: "Pharmacy and Biochemistry", es: "Farmacia y Bioquímica" },
    FO: { en: "Dentistry", es: "Odontología" },
    FE: { en: "Education", es: "Educación" },
    FQIQ: { en: "Chemistry and Chemical Engineering", es: "Química e Ingeniería Química" },
    FMV: { en: "Veterinary Medicine", es: "Medicina Veterinaria" },
    FCA: { en: "Administrative Sciences", es: "Ciencias Administrativas" },
    FCB: { en: "Biological Sciences", es: "Ciencias Biológicas" },
    FCC: { en: "Accounting", es: "Ciencias Contables" },
    FCE: { en: "Economics", es: "Ciencias Económicas" },
    FCF: { en: "Physical Sciences", es: "Ciencias Físicas" },
    FCM: { en: "Mathematical Sciences", es: "Ciencias Matemáticas" },
    FCCSS: { en: "Social Sciences", es: "Ciencias Sociales" },
    FIGMMG: { en: "Geological, Mining, Metallurgical and Geographic Engineering", es: "Ingeniería Geológica, Minera, Metalúrgica y Geográfica" },
    FII: { en: "Industrial Engineering", es: "Ingeniería Industrial" },
    FPSIC: { en: "Psychology", es: "Psicología" },
    // UNI has a FIEE too, and codes identify a faculty across the whole directory.
    "FIEE-SM": { en: "Electronic and Electrical Engineering", es: "Ingeniería Electrónica y Eléctrica" },
    FISI: { en: "Systems and Informatics Engineering", es: "Ingeniería de Sistemas e Informática" },
  },
} as const satisfies Record<University, Record<string, Record<Locale, string>>>;

export type FacultyCode = { [U in University]: keyof (typeof names)[U] }[University];

export const facultiesOf = (university: University) =>
  Object.keys(names[university]) as FacultyCode[];

export const FACULTY_CODES = UNIVERSITY_CODES.flatMap(facultiesOf) as [FacultyCode, ...FacultyCode[]];

export const facultyNames = Object.assign({}, ...Object.values(names)) as Record<
  FacultyCode,
  Record<Locale, string>
>;

const isFacultyCode = (code: string): code is FacultyCode => code in facultyNames;

/** `fallback` covers a faculty that exists in the database but not in this list yet. */
export const facultyName = (code: string, locale: Locale, fallback = code) =>
  isFacultyCode(code) ? facultyNames[code][locale] : fallback;

export const universityOf = (code: FacultyCode) =>
  UNIVERSITY_CODES.find((university) => code in names[university])!;

/** Null for any address that is not at a listed university. */
export function universityOfEmail(email: string) {
  const domain = email.trim().toLowerCase().split("@").at(-1);
  return UNIVERSITY_CODES.find((code) => UNIVERSITIES[code].domain === domain) ?? null;
}

/** Each faculty keeps one hue everywhere. Read by the *-faculty utilities in globals.css. */
export function facultyHue(code: string): CSSProperties & Record<"--hue", number> {
  const siblings: string[] = isFacultyCode(code) ? facultiesOf(universityOf(code)) : [code];
  return { "--hue": Math.round((siblings.indexOf(code) * 360) / siblings.length + 25) % 360 };
}
