"use client";

import { useRef, useState } from "react";
import { sendJson } from "@/lib/api-client";
import type { AskAnswer } from "@/lib/ai/querySchema";

type State =
  | { status: "idle" | "loading" | "error"; answer?: undefined }
  | { status: "done"; answer: AskAnswer };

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
      next = { status: "done", answer: await sendJson("/api/ai-search", "POST", { query: trimmed }) };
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
