"use client";

import { Lock } from "lucide-react";
import { useState } from "react";
import type { DirectoryRecord } from "@/lib/directory";
import { LockedArt } from "./LockedArt";
import { useLocale } from "./locale-provider";

/** Blurred preview of private media with the consent call to action. */
export function LockedMedia({ person }: { person: DirectoryRecord }) {
  const [asked, setAsked] = useState(false);
  const { t } = useLocale();
  const [type] = person.locked_media;
  if (!type) return null;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-line">
      <LockedArt person={person} className="absolute inset-0" />
      <div className="relative grid min-h-60 place-items-center bg-background/45 p-6 text-center backdrop-blur-md">
        <div>
          <span className="mx-auto grid size-11 place-items-center rounded-full bg-background/80">
            <Lock aria-hidden className="size-5" />
          </span>
          <p className="mt-3 text-base font-semibold">{t.profile.locked[type]}</p>
          <p className="mt-1 text-sm">{t.profile.lockedBody}</p>
          {/* Increment 5 replaces this with POST /api/unmask. */}
          <button
            type="button"
            onClick={() => setAsked(true)}
            className="mt-4 h-10 rounded-full bg-foreground px-5 text-sm font-semibold text-background transition-transform duration-200 active:scale-[0.98]"
          >
            {t.profile.unmask}
          </button>
          <p role="status" className="mt-3 min-h-10 text-sm text-balance">
            {asked && t.profile.unmaskSoon}
          </p>
        </div>
      </div>
    </div>
  );
}
