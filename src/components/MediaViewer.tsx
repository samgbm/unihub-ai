"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { type KeyboardEvent, useEffect, useRef } from "react";
import type { PortfolioItem } from "@/lib/account";
import { splitCaption } from "@/lib/caption";
import { cn } from "@/lib/cn";
import type { DirectoryRecord } from "@/lib/directory";
import { Avatar } from "./Avatar";
import { useLocale } from "./locale-provider";
import { ViewerMedia } from "./ViewerMedia";

type MediaViewerProps = {
  person: DirectoryRecord;
  items: PortfolioItem[];
  /** Position of the post on screen, or null when closed. */
  index: number | null;
  onIndex: (index: number) => void;
  onClose: () => void;
};

const control =
  "grid size-10 place-items-center rounded-full bg-white/15 text-white backdrop-blur-md transition-colors duration-200 hover:bg-white/25 focus-visible:outline-white";
const SWIPE_PX = 50;

/**
 * Full-screen photo and clip viewer. The stage has a fixed size and media is fitted into it:
 * an SVG without dimensions has no size of its own, so a box that shrinks to fit it vanishes.
 */
export function MediaViewer({ person, items, index, onIndex, onClose }: MediaViewerProps) {
  const { t } = useLocale();
  const { viewer } = t.account;
  const ref = useRef<HTMLDialogElement>(null);
  const swipeStart = useRef<number | null>(null);
  const item = index === null ? undefined : items[index];
  const open = item !== undefined;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open === open) return;
    if (open) dialog.showModal();
    else dialog.close();
  }, [open]);

  function step(by: number) {
    if (index !== null && items[index + by]) onIndex(index + by);
  }

  function onKeyDown(event: KeyboardEvent) {
    // A focused clip uses the arrow keys to seek.
    if (event.target instanceof HTMLVideoElement) return;
    if (event.key === "ArrowLeft") step(-1);
    if (event.key === "ArrowRight") step(1);
  }

  return (
    <dialog
      ref={ref}
      aria-label={item?.title || t.profile.portfolio}
      onClose={(event) => event.target === event.currentTarget && onClose()}
      onKeyDown={onKeyDown}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-black text-white opacity-0 transition-[opacity,overlay,display] transition-discrete duration-200 ease-snap open:opacity-100 starting:open:opacity-0"
    >
      {item && index !== null && (
        <div className="flex h-full flex-col">
          <header className="flex items-center gap-3 px-4 py-3">
            <Avatar person={person} size={36} className="size-9 text-sm" />
            <p className="min-w-0 flex-1 truncate text-sm font-semibold">
              {person.first_name} {person.last_name}
            </p>
            {items.length > 1 && (
              <p role="status" className="text-sm text-white/70 tabular-nums">
                {viewer.position(index + 1, items.length)}
              </p>
            )}
            <button type="button" onClick={onClose} aria-label={t.close} className={control}>
              <X aria-hidden className="size-5" />
            </button>
          </header>

          <div
            className="relative min-h-0 flex-1 touch-pan-y"
            onPointerDown={(event) => {
              swipeStart.current = event.pointerType === "touch" ? event.clientX : null;
            }}
            onPointerUp={(event) => {
              const moved = swipeStart.current === null ? 0 : event.clientX - swipeStart.current;
              swipeStart.current = null;
              if (Math.abs(moved) > SWIPE_PX) step(moved > 0 ? -1 : 1);
            }}
          >
            <ViewerMedia key={item.media_id} item={item} />
            {index > 0 && (
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label={viewer.previous}
                className={cn(control, "absolute top-1/2 left-3 -translate-y-1/2")}
              >
                <ChevronLeft aria-hidden className="size-5" />
              </button>
            )}
            {index < items.length - 1 && (
              <button
                type="button"
                onClick={() => step(1)}
                aria-label={viewer.next}
                className={cn(control, "absolute top-1/2 right-3 -translate-y-1/2")}
              >
                <ChevronRight aria-hidden className="size-5" />
              </button>
            )}
          </div>

          <p className="mx-auto min-h-14 w-full max-w-2xl px-5 py-4 text-sm leading-relaxed break-words">
            {splitCaption(item.title).map(({ text, isTag }, position) => (
              <span key={position} className={cn(isTag && "font-medium text-sky-300")}>{text}</span>
            ))}
          </p>
        </div>
      )}
    </dialog>
  );
}
