import { accountEn, accountEs } from "./i18n-account";

export const locales = ["en", "es"] as const;
export type Locale = (typeof locales)[number];

export const LOCALE_COOKIE = "locale";

const en = {
  account: accountEn,
  metaDescription:
    "Find classmates, mentors and collaborators across your university, with contact details kept private until you both agree to share them.",
  ask: {
    label: "Ask UniHub",
    placeholder: "Who are you looking for?",
    submit: "Search",
    examples: [
      "Architecture mentors with CAD",
      "CS teammates for hackathons",
      "Alumni open to mentoring",
    ],
    working: "Reading your question",
    clear: "Clear search",
    pills: {
      university: "University",
      faculty: "Faculty",
      status: "Status",
      mentor: "Mentor",
      skill: "Skill",
      connection: "Connection",
    },
    yes: "Yes",
    no: "No",
    keywords: "Keyword match",
    keywordSummary: "Matched on keywords, because the AI search was not available.",
    noFilters: "Nothing to filter on yet. Mention a university, a faculty, a skill, mentoring or alumni.",
    reason: {
      subject: {
        ACTIVE: (faculty: string) => `${faculty} student`,
        EXCHANGE: (faculty: string) => `${faculty} exchange student`,
        ON_LEAVE: (faculty: string) => `${faculty} student on leave`,
        ALUMNI: (faculty: string) => `${faculty} graduate`,
      },
      knows: (skills: string) => `knows ${skills}`,
      mentor: "is open to mentoring",
      edges: {
        MENTOR: (names: string) => `already mentors ${names}`,
        TEAMMATE: (names: string) => `has teamed up with ${names}`,
        CLUB_PEER: (names: string) => `shares a club with ${names}`,
      },
      sentence: (subject: string, clauses: string) =>
        clauses ? `${subject} who ${clauses}.` : `${subject}.`,
    },
  },
  toggleTheme: "Switch between light and dark theme",
  language: "Language",
  status: {
    label: "System Status",
    checking: "Checking",
    online: "Online",
    offline: "Offline",
  },
  hero: {
    title: "Find your people on campus.",
    body: "Students, mentors and alumni at UNI, UPC and San Marcos. Contact details stay hidden until you both agree to share them.",
  },
  close: "Close",
  filters: {
    title: "Filters",
    expand: "Expand filters",
    collapse: "Collapse filters",
    university: "University",
    faculty: "Faculty",
    facultyHint: "Choose a university to filter by faculty.",
    status: "Academic status",
    any: "All",
    ACTIVE: "Active",
    ALUMNI: "Alumni",
    mentor: "Open to mentor",
    reset: "Reset filters",
    show: (count: number) => (count === 1 ? "Show 1 person" : `Show ${count} people`),
  },
  spotlight: {
    title: "Campus spotlight",
    topMentor: "Top campus mentor",
    mentors: "Active mentors",
    mentorsHint: (name: string) => `Meet ${name}`,
    matches: "Cross-faculty matches",
    matchesHint: (a: string, b: string) => `${a} and ${b}`,
    portfolios: "Portfolios to explore",
    portfoliosHint: (name: string) => `Start with ${name}`,
  },
  directory: {
    title: "Directory",
    count: (count: number) => (count === 1 ? "1 person" : `${count} people`),
    loading: "Loading the directory",
    connections: (count: number) => (count === 1 ? "1 connection" : `${count} connections`),
    maskedEmail: "Hidden email",
    maskedPhone: "Hidden phone",
    dummy: "Dummy profile, not a real student",
    emptyTitle: "No one matches these filters",
    emptyBody: "Try another faculty, or reset the filters to see everyone.",
    errorTitle: "The directory didn't load",
    errorBody: "Check your connection, then try again.",
    retry: "Try again",
  },
  academicStatus: {
    ACTIVE: "Active student",
    EXCHANGE: "Exchange student",
    ON_LEAVE: "On leave",
    ALUMNI: "Alumni",
  },
  profile: {
    verified: "Student email verified",
    since: (year: number) => `Enrolled in ${year}`,
    skills: "Skills",
    contact: "Contact",
    relationships: "Connections",
    noRelationships: "No connections yet.",
    kinds: {
      MENTOR: "Mentor",
      MENTEE: "Mentee",
      TEAMMATE: "Teammate",
      CLUB_PEER: "Club peer",
    },
    links: "Public links",
    portfolio: "Portfolio",
    locked: (count: number) => (count === 1 ? "1 private post" : `${count} private posts`),
    lockedBody: "Opens once you both agree to share.",
  },
};

export type Dictionary = typeof en;

const es: Dictionary = {
  account: accountEs,
  metaDescription:
    "Encuentra compañeros, mentores y colaboradores en tu universidad. Los datos de contacto son privados hasta que ambos acepten compartirlos.",
  ask: {
    label: "Pregunta a UniHub",
    placeholder: "¿A quién buscas?",
    submit: "Buscar",
    examples: [
      "Mentores de Arquitectura con CAD",
      "Compañeros de equipo de computación para hackatones",
      "Egresados disponibles como mentores",
    ],
    working: "Leyendo tu pregunta",
    clear: "Borrar búsqueda",
    pills: {
      university: "Universidad",
      faculty: "Facultad",
      status: "Situación",
      mentor: "Mentor",
      skill: "Habilidad",
      connection: "Conexión",
    },
    yes: "Sí",
    no: "No",
    keywords: "Por palabras clave",
    keywordSummary:
      "Resultados por palabras clave, porque la búsqueda con IA no estaba disponible.",
    noFilters:
      "Aún no hay nada que filtrar. Menciona una universidad, una facultad, una habilidad, mentoría o egresados.",
    reason: {
      subject: {
        ACTIVE: (faculty) => `Estudiante de ${faculty}`,
        EXCHANGE: (faculty) => `Estudiante de intercambio en ${faculty}`,
        ON_LEAVE: (faculty) => `Estudiante de ${faculty} en licencia`,
        ALUMNI: (faculty) => `Persona egresada de ${faculty}`,
      },
      knows: (skills) => `maneja ${skills}`,
      mentor: "ofrece mentoría",
      edges: {
        MENTOR: (names) => `ya es mentor de ${names}`,
        TEAMMATE: (names) => `formó equipo con ${names}`,
        CLUB_PEER: (names) => `comparte club con ${names}`,
      },
      sentence: (subject, clauses) =>
        clauses ? `${subject} que ${clauses}.` : `${subject}.`,
    },
  },
  toggleTheme: "Cambiar entre tema claro y oscuro",
  language: "Idioma",
  status: {
    label: "Estado del sistema",
    checking: "Comprobando",
    online: "En línea",
    offline: "Sin conexión",
  },
  hero: {
    title: "Encuentra a tu gente en el campus.",
    body: "Estudiantes, mentores y egresados de la UNI, UPC y San Marcos. Los datos de contacto permanecen ocultos hasta que ambos acepten compartirlos.",
  },
  close: "Cerrar",
  filters: {
    title: "Filtros",
    expand: "Expandir filtros",
    collapse: "Contraer filtros",
    university: "Universidad",
    faculty: "Facultad",
    facultyHint: "Elige una universidad para filtrar por facultad.",
    status: "Situación académica",
    any: "Todos",
    ACTIVE: "Activos",
    ALUMNI: "Egresados",
    mentor: "Disponible como mentor",
    reset: "Restablecer filtros",
    show: (count) => (count === 1 ? "Ver 1 persona" : `Ver ${count} personas`),
  },
  spotlight: {
    title: "Destacados del campus",
    topMentor: "Mentor destacado del campus",
    mentors: "Mentores activos",
    mentorsHint: (name) => `Conoce a ${name}`,
    matches: "Conexiones entre facultades",
    matchesHint: (a, b) => `${a} y ${b}`,
    portfolios: "Portafolios por descubrir",
    portfoliosHint: (name) => `Empieza por ${name}`,
  },
  directory: {
    title: "Directorio",
    count: (count) => (count === 1 ? "1 persona" : `${count} personas`),
    loading: "Cargando el directorio",
    connections: (count) => (count === 1 ? "1 conexión" : `${count} conexiones`),
    maskedEmail: "Correo oculto",
    maskedPhone: "Teléfono oculto",
    dummy: "Perfil de prueba, no es un estudiante real",
    emptyTitle: "Nadie coincide con estos filtros",
    emptyBody: "Prueba con otra facultad o restablece los filtros para ver a todos.",
    errorTitle: "No se pudo cargar el directorio",
    errorBody: "Revisa tu conexión e inténtalo de nuevo.",
    retry: "Reintentar",
  },
  academicStatus: {
    ACTIVE: "Estudiante activo",
    EXCHANGE: "Estudiante de intercambio",
    ON_LEAVE: "En licencia",
    ALUMNI: "Egresado",
  },
  profile: {
    verified: "Correo de estudiante verificado",
    since: (year) => `Ingresó en ${year}`,
    skills: "Habilidades",
    contact: "Contacto",
    relationships: "Conexiones",
    noRelationships: "Aún no tiene conexiones.",
    kinds: {
      MENTOR: "Mentor",
      MENTEE: "Aprendiz",
      TEAMMATE: "Compañero de equipo",
      CLUB_PEER: "Compañero de club",
    },
    links: "Enlaces públicos",
    portfolio: "Portafolio",
    locked: (count) => (count === 1 ? "1 publicación privada" : `${count} publicaciones privadas`),
    lockedBody: "Se abre cuando ambos acepten compartir.",
  },
};

export const dictionaries: Record<Locale, Dictionary> = { en, es };

function isLocale(value: string | undefined): value is Locale {
  return locales.some((locale) => locale === value);
}

/** Saved choice first, then the browser's preferred languages, then English. */
export function resolveLocale(
  cookie: string | undefined,
  acceptLanguage: string | null,
): Locale {
  if (isLocale(cookie)) return cookie;
  const preferred = (acceptLanguage ?? "")
    .split(",")
    .map((tag) => tag.trim().slice(0, 2).toLowerCase());
  return preferred.find(isLocale) ?? "en";
}
