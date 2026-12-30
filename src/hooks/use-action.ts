"use client";

import { useState } from "react";
import type { ErrorCode } from "@/lib/account";
import { errorCode } from "@/lib/api-client";

/** Runs one request at a time and keeps its error for display. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorCode | null>(null);

  async function run(action: () => Promise<unknown>) {
    if (busy) return false;
    setBusy(true);
    setError(null);
    try {
      await action();
      return true;
    } catch (thrown) {
      setError(errorCode(thrown));
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, run };
}
