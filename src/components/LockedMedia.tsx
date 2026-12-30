"use client";

import { Lock } from "lucide-react";
import type { DirectoryRecord } from "@/lib/directory";
import { LockedArt } from "./LockedArt";
import { useLocale } from "./locale-provider";

/** Says how much private work someone has. The browser is never sent the files themselves. */
export function LockedMedia({ person }: { person: DirectoryRecord }) {
  const { t } = useLocale();

  return (
    <div className="relative overflow-hidden rounded-2xl border border-line">
      <LockedArt person={person} className="absolute inset-0" />
      <div className="relative grid min-h-44 place-items-center bg-background/45 p-6 text-center backdrop-blur-md">
        <div>
          <span className="mx-auto grid size-11 place-items-center rounded-full bg-background/80">
            <Lock aria-hidden className="size-5" />
          </span>
          <p className="mt-3 text-base font-semibold">{t.profile.locked(person.locked_media.length)}</p>
          <p className="mt-1 text-sm">{t.profile.lockedBody}</p>
        </div>
      </div>
    </div>
  );
}
