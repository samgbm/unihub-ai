"use client";

import { Search } from "lucide-react";
import { ASK_INPUT_ID } from "./AskUniHubBar";
import { useLocale } from "./locale-provider";

/** In reach in the navbar, except on phones, where there is no room for it. Focusing the bar also scrolls it into view. */
export function SearchTrigger() {
  const { t } = useLocale();

  return (
    <button
      type="button"
      aria-label={t.ask.label}
      onClick={() => document.getElementById(ASK_INPUT_ID)?.focus()}
      className="hidden h-9 shrink-0 items-center gap-2 rounded-full bg-fill px-2.5 text-sm text-muted transition-colors duration-200 hover:text-foreground sm:flex md:w-64 md:px-3"
    >
      <Search aria-hidden className="size-4 shrink-0" />
      <span className="hidden md:inline">{t.ask.label}</span>
      <kbd aria-hidden className="ml-auto hidden font-mono text-xs md:inline">⌘K</kbd>
    </button>
  );
}
