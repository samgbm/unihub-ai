"use client";

import { X } from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { useLocale } from "./locale-provider";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  label: string;
  className?: string;
  children: ReactNode;
};

/** Centered native dialog. SlideOver is the version that slides in from an edge. */
export function Modal({ open, onClose, label, className, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useLocale();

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
      onClick={(event) => event.target === event.currentTarget && onClose()}
      className={cn(
        "m-auto w-[calc(100%-2rem)] max-w-[420px] rounded-3xl border border-line bg-background text-foreground shadow-2xl shadow-black/20",
        "scale-[0.97] opacity-0 transition-[opacity,scale,overlay,display] transition-discrete duration-200 ease-snap open:scale-100 open:opacity-100 starting:open:scale-[0.97] starting:open:opacity-0",
        "backdrop:bg-black/0 backdrop:transition-[background-color,overlay,display] backdrop:transition-discrete backdrop:duration-200 open:backdrop:bg-black/45 starting:open:backdrop:bg-black/0",
        className,
      )}
    >
      <div className="relative">
        {children}
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-fill/80 text-muted backdrop-blur-md transition-colors duration-200 hover:text-foreground"
        >
          <X aria-hidden className="size-4.5" />
        </button>
      </div>
    </dialog>
  );
}
