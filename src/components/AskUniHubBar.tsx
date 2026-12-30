"use client";

import { ArrowUp, LoaderCircle, Sparkles, X } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Ask } from "@/hooks/use-ask";
import { AskFilterPills } from "./AskFilterPills";
import { useLocale } from "./locale-provider";

/** The navbar's search button focuses the bar through this id. */
export const ASK_INPUT_ID = "ask-unihub";

const roundButton = "grid size-9 shrink-0 place-items-center rounded-full transition-colors duration-200";

export function AskUniHubBar({ ask }: { ask: Ask }) {
  const { t } = useLocale();
  const input = useRef<HTMLInputElement>(null);
  const loading = ask.status === "loading";

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      input.current?.focus();
      input.current?.select();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <section aria-label={t.ask.label} className="mt-6">
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          void ask.ask(ask.query);
        }}
        className="flex h-14 items-center gap-3 rounded-full border border-line bg-fill/60 pr-2.5 pl-5 backdrop-blur-md transition-[border-color,box-shadow] duration-200 focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15"
      >
        <Sparkles aria-hidden className="size-5 shrink-0 text-accent" />
        <input
          ref={input}
          id={ASK_INPUT_ID}
          value={ask.query}
          onChange={(event) => ask.setQuery(event.target.value)}
          maxLength={200}
          autoComplete="off"
          enterKeyHint="search"
          aria-label={t.ask.label}
          aria-keyshortcuts="Meta+K Control+K"
          placeholder={t.ask.placeholder}
          className="h-full min-w-0 flex-1 scroll-mt-24 bg-transparent text-base outline-none placeholder:text-muted"
        />
        {ask.query || ask.status !== "idle" ? (
          <button
            type="button"
            aria-label={t.ask.clear}
            onClick={() => {
              ask.clear();
              input.current?.focus();
            }}
            className={`${roundButton} text-muted hover:bg-foreground/5 hover:text-foreground`}
          >
            <X aria-hidden className="size-4.5" />
          </button>
        ) : (
          <kbd aria-hidden className="font-mono text-xs text-muted max-sm:hidden">⌘K</kbd>
        )}
        <button
          type="submit"
          aria-label={t.ask.submit}
          disabled={loading || !ask.query.trim()}
          className={`${roundButton} bg-foreground text-background disabled:opacity-30`}
        >
          {loading ? (
            <LoaderCircle aria-hidden className="size-4.5 animate-spin" />
          ) : (
            <ArrowUp aria-hidden className="size-4.5" />
          )}
        </button>
      </form>

      <ul className="mt-3 flex flex-wrap gap-2">
        {t.ask.examples.map((example) => (
          <li key={example}>
            <button
              type="button"
              onClick={() => void ask.ask(example)}
              className="min-h-9 rounded-full border border-line px-4 py-1.5 text-left text-sm transition-colors duration-200 hover:bg-fill"
            >
              {example}
            </button>
          </li>
        ))}
      </ul>

      {/* Holds its height from the moment a question is sent, so the answer shifts nothing. */}
      {(loading || ask.answer) && (
        <div className="mt-5 min-h-23 sm:min-h-14">
          {ask.answer ? (
            <AskFilterPills answer={ask.answer} />
          ) : (
            <div aria-hidden className="flex animate-pulse gap-2">
              <span className="h-7 w-28 rounded-full bg-fill" />
              <span className="h-7 w-20 rounded-full bg-fill" />
              <span className="h-7 w-24 rounded-full bg-fill" />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
