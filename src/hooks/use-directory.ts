"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchJson } from "@/lib/api-client";
import type { DirectoryRecord } from "@/lib/directory";
import type { Filters } from "./use-filters";

type Page = DirectoryRecord[] | "error";

/**
 * Loads the filtered list plus the whole campus, which the spotlight and the drawer's
 * peer links need whatever the filters are. A new filter shows matches from that list at
 * once, then the API's own answer replaces them. Results are kept per query string until
 * `version` changes, and stay on screen while newer ones load.
 */
export function useDirectory(
  { search, matches }: Pick<Filters, "search" | "matches">,
  version: number,
) {
  const [pages, setPages] = useState<Record<string, Page>>({});
  const requested = useRef({ version, keys: new Set<string>() });

  const load = useCallback(async (key: string) => {
    const { keys } = requested.current;
    if (keys.has(key)) return;
    keys.add(key);
    let page: Page;
    try {
      page = (await fetchJson<{ data: DirectoryRecord[] }>(`/api/directory${key}`)).data;
    } catch {
      page = "error";
      keys.delete(key);
    }
    // A change made meanwhile has already asked for a newer copy.
    if (keys !== requested.current.keys) return;
    setPages((current) => ({ ...current, [key]: page }));
  }, []);

  useEffect(() => {
    if (requested.current.version !== version) requested.current = { version, keys: new Set() };
    void load("");
    void load(search);
  }, [load, search, version]);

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
