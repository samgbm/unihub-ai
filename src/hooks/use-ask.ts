"use client";

import { useRef, useState } from "react";
import type { AskAnswer } from "@/lib/ai/querySchema";

const TIMEOUT_MS = 10_000;

type State =
  | { status: "idle" | "loading" | "error"; answer?: undefined }
  | { status: "done"; answer: AskAnswer };

async function fetchAnswer(query: string): Promise<AskAnswer> {
  const response = await fetch("/api/ai-search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`AI search responded ${response.status}`);
  return response.json();
}

/** One Ask UniHub question at a time. A newer question or a clear drops the older answer. */
export function useAsk(onAnswer: () => void) {
  const [state, setState] = useState<State>({ status: "idle" });
  const [query, setQuery] = useState("");
  const latest = useRef(0);

  async function ask(question: string) {
    const trimmed = question.trim();
    if (!trimmed) return;

    const id = ++latest.current;
    setQuery(trimmed);
    setState({ status: "loading" });
    let next: State;
    try {
      next = { status: "done", answer: await fetchAnswer(trimmed) };
    } catch {
      next = { status: "error" };
    }
    if (id !== latest.current) return;
    if (next.status === "done") onAnswer();
    setState(next);
  }

  return {
    ...state,
    query,
    setQuery,
    ask,
    retry: () => void ask(query),
    clear() {
      latest.current++;
      setQuery("");
      setState({ status: "idle" });
    },
  };
}

export type Ask = ReturnType<typeof useAsk>;
