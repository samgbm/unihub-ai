"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DirectoryRecord } from "@/lib/directory";
import type { Filters } from "./use-filters";

const TIMEOUT_MS = 10_000;

type Page = DirectoryRecord[] | "error";

async function fetchDirectory(search: string): Promise<DirectoryRecord[]> {
  const response = await fetch(`/api/directory${search}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Directory responded ${response.status}`);
  const body: { data: DirectoryRecord[] } = await response.json();
  return body.data;
}

/**
 * Loads the filtered list plus the whole campus, which the spotlight and the drawer's
 * peer links need whatever the filters are. A new filter shows matches from that list at
 * once, then the API's own answer replaces them. Results are kept per query string.
 */
export function useDirectory({ search, matches }: Pick<Filters, "search" | "matches">) {
  const [pages, setPages] = useState<Record<string, Page>>({});
  const requested = useRef(new Set<string>());

  const load = useCallback(async (key: string) => {
    if (requested.current.has(key)) return;
    requested.current.add(key);
    let page: Page;
    try {
      page = await fetchDirectory(key);
    } catch {
      page = "error";
      requested.current.delete(key);
    }
    setPages((current) => ({ ...current, [key]: page }));
  }, []);

  useEffect(() => {
    void load("");
    void load(search);
  }, [load, search]);

  const everyone = Array.isArray(pages[""]) ? pages[""] : undefined;
  const page = pages[search] ?? everyone?.filter(matches);

  return {
    everyone,
    everyoneFailed: pages[""] === "error",
    students: Array.isArray(page) ? page : undefined,
    failed: page === "error",
    retry() {
      setPages((current) =>
        Object.fromEntries(Object.entries(current).filter(([, value]) => value !== "error")),
      );
      void load("");
      void load(search);
    },
  };
}
