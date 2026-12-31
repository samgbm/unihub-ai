"use client";

import { LoaderCircle } from "lucide-react";
import { useState } from "react";
import type { PortfolioItem } from "@/lib/account";
import { cn } from "@/lib/cn";
import { useLocale } from "./locale-provider";

/** One photo or clip, fitted inside the viewer's stage, with loading and failure states. */
export function ViewerMedia({ item }: { item: PortfolioItem }) {
  const { viewer } = useLocale().t.account;
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const look = cn(
    "absolute inset-0 size-full object-contain transition-opacity duration-200",
    state !== "ready" && "opacity-0",
  );

  if (state === "failed") {
    return (
      <p role="alert" className="grid h-full place-items-center px-6 text-center text-sm text-white/80">
        {viewer.failed}
      </p>
    );
  }
  return (
    <>
      {state === "loading" && (
        <LoaderCircle aria-hidden className="absolute inset-0 m-auto size-6 animate-spin text-white/70" />
      )}
      {item.kind === "VIDEO" ? (
        <video
          src={item.url}
          controls
          autoPlay
          loop
          playsInline
          aria-label={item.title || undefined}
          onLoadedMetadata={() => setState("ready")}
          onError={() => setState("failed")}
          className={look}
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- a private file, which the optimizer cannot fetch
        <img
          src={item.url}
          alt={item.title}
          draggable={false}
          onLoad={() => setState("ready")}
          onError={() => setState("failed")}
          className={look}
        />
      )}
    </>
  );
}
