"use client";

import { Search } from "lucide-react";
import { useLocale } from "./locale-provider";

/** Placeholder for the "Ask UniHub" bar (Increment 4). */
export function SearchTrigger() {
  const { t } = useLocale();

  return (
    <button
      type="button"
      disabled
      aria-label={t.searchSoon}
      title={t.searchSoon}
      className="flex h-9 shrink-0 cursor-not-allowed items-center gap-2 rounded-full bg-fill px-2.5 text-sm text-muted md:w-64 md:px-3"
    >
      <Search aria-hidden className="size-4 shrink-0" />
      <span className="hidden md:inline">{t.search}</span>
      <kbd className="ml-auto hidden font-mono text-xs md:inline">⌘K</kbd>
    </button>
  );
}
