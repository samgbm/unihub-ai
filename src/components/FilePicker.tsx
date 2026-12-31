"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type FilePickerProps = {
  onPick: (files: File[]) => void;
  multiple?: boolean;
  accept?: string;
  disabled?: boolean;
  children: ReactNode;
};

/** A button-styled file input. The real input stays focusable, so the keyboard works. */
export function FilePicker({ onPick, multiple, accept = "image/*", disabled, children }: FilePickerProps) {
  return (
    <label
      className={cn(
        "btn btn-quiet h-9 cursor-pointer px-4 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--focus)",
        disabled && "pointer-events-none opacity-40",
      )}
    >
      {children}
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={(event) => {
          onPick([...(event.target.files ?? [])]);
          // Lets the same file be picked again after a failure.
          event.target.value = "";
        }}
        className="sr-only"
      />
    </label>
  );
}
