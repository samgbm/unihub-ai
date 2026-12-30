"use client";

import Image from "next/image";
import { useState } from "react";
import type { PortfolioItem } from "@/lib/account";
import { cn } from "@/lib/cn";
import { useLocale } from "./locale-provider";
import { Modal } from "./Modal";

function Tile({ item, onOpen }: { item: PortfolioItem; onOpen: () => void }) {
  const { request } = useLocale().t.account;
  const [loaded, setLoaded] = useState(false);

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={request.openImage(item.title)}
      className="relative aspect-[4/3] overflow-hidden rounded-xl border border-line bg-fill transition-[border-color] duration-200 hover:border-foreground/30 first:col-span-2 first:aspect-[16/10]"
    >
      <Image
        src={item.url}
        alt=""
        fill
        // Private files: the optimizer has no session, so it could not fetch them.
        unoptimized
        onLoad={() => setLoaded(true)}
        className={cn(
          "object-cover transition-[filter,scale,opacity] duration-500 ease-snap",
          !loaded && "scale-105 opacity-0 blur-lg",
        )}
      />
    </button>
  );
}

/** Someone's private work, once they have agreed to share it. */
export function PortfolioGallery({ items }: { items: PortfolioItem[] }) {
  const { t } = useLocale();
  // Kept while the dialog closes, so the image does not vanish before it.
  const [shown, setShown] = useState<PortfolioItem>();
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        {items.map((item) => (
          <Tile
            key={item.media_id}
            item={item}
            onOpen={() => {
              setShown(item);
              setOpen(true);
            }}
          />
        ))}
      </div>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        label={shown?.title || t.profile.portfolio}
        className="w-fit max-w-[min(1100px,calc(100%-2rem))] overflow-hidden"
      >
        {shown && (
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element -- its size is unknown until it loads */}
            <img src={shown.url} alt={shown.title} className="max-h-[80dvh] w-auto max-w-full" />
            {shown.title && <figcaption className="px-5 py-3.5 text-sm font-medium">{shown.title}</figcaption>}
          </figure>
        )}
      </Modal>
    </>
  );
}
