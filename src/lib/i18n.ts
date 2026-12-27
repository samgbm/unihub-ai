export const locales = ["en", "es"] as const;
export type Locale = (typeof locales)[number];

export const LOCALE_COOKIE = "locale";

const en = {
  metaDescription:
    "Find classmates, mentors and collaborators across your university, with contact details kept private until you both agree to share them.",
  search: "Search UniHub",
  searchSoon: "Search is coming soon",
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
    body: "Describe who you need, whether that is a study partner, a mentor or someone in another faculty, and UniHub AI will help you find them.",
    privacy: "Contact details stay hidden until you both agree to share them.",
  },
};

export type Dictionary = typeof en;

const es: Dictionary = {
  metaDescription:
    "Encuentra compañeros, mentores y colaboradores en tu universidad. Los datos de contacto son privados hasta que ambos acepten compartirlos.",
  search: "Buscar en UniHub",
  searchSoon: "La búsqueda estará disponible pronto",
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
    body: "Describe a quién necesitas, ya sea alguien con quien estudiar, un mentor o una persona de otra facultad, y UniHub AI te ayudará a encontrarla.",
    privacy:
      "Los datos de contacto permanecen ocultos hasta que ambos acepten compartirlos.",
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
