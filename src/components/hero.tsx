"use client";

import { useLocale } from "./locale-provider";

export function Hero() {
  const { t } = useLocale();

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-32">
      <h1 className="max-w-[12ch] text-5xl leading-[1.02] font-semibold tracking-[-0.04em] text-balance sm:text-7xl lg:text-8xl">
        {t.hero.title}
      </h1>
      <p className="mt-8 max-w-[52ch] text-lg leading-relaxed text-pretty sm:text-xl">
        {t.hero.body}
      </p>
      <p className="mt-4 max-w-[52ch] text-base leading-relaxed text-pretty text-muted">
        {t.hero.privacy}
      </p>
    </section>
  );
}
