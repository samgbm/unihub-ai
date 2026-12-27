"use client";

import { locales, type Locale } from "@/lib/i18n";
import { useLocale } from "./locale-provider";

const names: Record<Locale, string> = { en: "English", es: "Español" };

export function LanguageToggle() {
  const { locale, setLocale, t } = useLocale();

  return (
    <div
      role="group"
      aria-label={t.language}
      className="flex shrink-0 rounded-full bg-fill p-0.5"
    >
      {locales.map((option) => (
        <button
          key={option}
          type="button"
          lang={option}
          aria-label={names[option]}
          aria-pressed={option === locale}
          onClick={() => setLocale(option)}
          className="h-8 rounded-full px-2.5 text-xs font-medium text-muted transition-colors hover:text-foreground aria-pressed:bg-raised aria-pressed:text-foreground aria-pressed:shadow-sm"
        >
          {option.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
