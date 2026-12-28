"use client";

import { useLocale } from "./locale-provider";

export function Hero() {
  const { t } = useLocale();

  return (
    <header>
      <h1 className="text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-4xl">
        {t.hero.title}
      </h1>
      <p className="mt-2 max-w-[68ch] text-base leading-relaxed text-pretty text-muted">
        {t.hero.body}
      </p>
    </header>
  );
}
