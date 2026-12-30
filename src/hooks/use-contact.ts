"use client";

import { useEffect, useState } from "react";
import type { UnmaskedContact } from "@/lib/account";
import { fetchJson } from "@/lib/api-client";

/** Someone's real contact details, loaded only once both people have agreed. */
export function useContact(personId: string, approved: boolean) {
  const [result, setResult] = useState<{ id: string; contact: UnmaskedContact | null }>();

  useEffect(() => {
    if (!approved) return;
    let active = true;
    fetchJson<{ unmasked: UnmaskedContact }>(`/api/unmask?person=${personId}`)
      .then(({ unmasked }) => active && setResult({ id: personId, contact: unmasked }))
      .catch(() => active && setResult({ id: personId, contact: null }));
    return () => {
      active = false;
    };
  }, [personId, approved]);

  // Checked on every render, so the details disappear as soon as sharing ends.
  const loaded = approved && result?.id === personId ? result : undefined;
  return { contact: loaded?.contact ?? undefined, failed: loaded?.contact === null };
}
