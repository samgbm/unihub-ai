"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useLocale } from "./locale-provider";

type SlideOverProps = {
  open: boolean;
  onClose: () => void;
  side: "left" | "right";
  label: string;
  className?: string;
  children: ReactNode;
};

const sides = {
  left: "right-auto left-0 border-r -translate-x-full starting:open:-translate-x-full",
  right: "right-0 left-auto border-l translate-x-full starting:open:translate-x-full",
};

/** Native modal dialog, so focus trapping, Escape and the inert page come from the browser. */
export function SlideOver({ open, onClose, side, label, className, children }: SlideOverProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useLocale();

  // Mount the content on first open, then keep it so it stays visible while sliding out.
  const [opened, setOpened] = useState(open);
  if (open && !opened) setOpened(true);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open === open) return;
    if (open) dialog.showModal();
    else dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      // React also passes on the close event of a dialog nested inside this one.
      onClose={(event) => event.target === event.currentTarget && onClose()}
      // The panel fills the dialog, so a click on the dialog itself is on the backdrop.
      onClick={(event) => event.target === event.currentTarget && onClose()}
      className={cn(
        "fixed inset-y-0 m-0 h-dvh max-h-none w-full border-line bg-background/90 text-foreground backdrop-blur-md backdrop-saturate-150",
        "transition-[translate,overlay,display] transition-discrete duration-200 ease-drawer open:translate-x-0",
        "backdrop:bg-black/0 backdrop:transition-[background-color,overlay,display] backdrop:transition-discrete backdrop:duration-200 open:backdrop:bg-black/35 starting:open:backdrop:bg-black/0",
        sides[side],
        className,
      )}
    >
      <div className="relative h-full">
        {/* First in the DOM, so it takes focus when the dialog opens. */}
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="absolute top-3 right-3 z-10 grid size-9 place-items-center rounded-full bg-fill text-muted transition-colors duration-200 hover:text-foreground"
        >
          <X aria-hidden className="size-4.5" />
        </button>
        {opened && children}
      </div>
    </dialog>
  );
}
