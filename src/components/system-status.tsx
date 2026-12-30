"use client";

import { useEffect, useState } from "react";
import { useLocale } from "./locale-provider";

type Status = "checking" | "online" | "offline";

const POLL_INTERVAL_MS = 60_000;
const RETRY_INTERVAL_MS = 5_000;
const TIMEOUT_MS = 8_000;

const dotColor: Record<Status, string> = {
  checking: "bg-muted",
  online: "bg-online",
  offline: "bg-offline",
};

async function fetchStatus(): Promise<Status> {
  try {
    const response = await fetch("/api/health", {
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return "offline";
    const body: { status?: unknown } = await response.json();
    return body.status === "ok" ? "online" : "offline";
  } catch {
    return "offline";
  }
}

export function SystemStatus() {
  const [status, setStatus] = useState<Status>("checking");
  const { t } = useLocale();

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;

    async function check() {
      let delay = POLL_INTERVAL_MS;
      // Background tabs skip the request so they don't generate idle traffic.
      if (!document.hidden) {
        const next = await fetchStatus();
        if (!active) return;
        setStatus(next);
        if (next === "offline") delay = RETRY_INTERVAL_MS;
      }
      timer = setTimeout(check, delay);
    }

    void check();

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  return (
    <p
      role="status"
      className="flex shrink-0 items-center max-sm:sr-only gap-2 text-xs font-medium text-muted"
    >
      <span aria-hidden className={`size-2 rounded-full ${dotColor[status]}`} />
      <span className="max-lg:sr-only">
        {`${t.status.label}: ${t.status[status]}`}
      </span>
    </p>
  );
}
