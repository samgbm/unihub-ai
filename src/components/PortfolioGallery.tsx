"use client";

import { useState } from "react";
import type { PortfolioItem } from "@/lib/account";
import { tagsIn } from "@/lib/caption";
import { cn } from "@/lib/cn";
import type { DirectoryRecord } from "@/lib/directory";
import { useLocale } from "./locale-provider";
import { MediaTile } from "./MediaTile";
import { MediaViewer } from "./MediaViewer";

/** Someone's private photos and clips, once they have agreed to share them. */
export function PortfolioGallery({ person, items }: { person: DirectoryRecord; items: PortfolioItem[] }) {
  const { request, viewer } = useLocale().t.account;
  const [tag, setTag] = useState<string | null>(null);
  const [index, setIndex] = useState<number | null>(null);

  const tags = [...new Set(items.flatMap((item) => tagsIn(item.title)))];
  // A tag can disappear when its owner edits a caption, so fall back to everything.
  const active = tag !== null && tags.includes(tag) ? tag : null;
  const shown = active ? items.filter((item) => tagsIn(item.title).includes(active)) : items;

  return (
    <>
      {tags.length > 0 && (
        <div role="group" aria-label={viewer.tags} className="mb-3 flex flex-wrap gap-1.5">
          {[null, ...tags].map((option) => (
            <button
              key={option ?? ""}
              type="button"
              aria-pressed={option === active}
              onClick={() => setTag(option)}
              className={cn(
                "h-8 max-w-full truncate rounded-full border px-3 text-xs font-medium transition-colors duration-200",
                option === active
                  ? "border-foreground bg-foreground text-background"
                  : "border-line hover:bg-fill",
              )}
            >
              {option === null ? viewer.allTags : `#${option}`}
            </button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-3 gap-1 overflow-hidden rounded-xl">
        {shown.map((item, position) => (
          <button
            key={item.media_id}
            type="button"
            onClick={() => setIndex(position)}
            aria-label={request.openImage(item.title)}
            className="relative aspect-square overflow-hidden bg-fill transition-opacity duration-200 hover:opacity-85 focus-visible:-outline-offset-2 only:col-span-3 only:aspect-[4/3]"
          >
            <MediaTile item={item} />
          </button>
        ))}
      </div>
      <MediaViewer
        person={person}
        items={shown}
        index={index}
        onIndex={setIndex}
        onClose={() => setIndex(null)}
      />
    </>
  );
}
