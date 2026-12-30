"use client";

import { type ReactNode, useId } from "react";
import { cn } from "@/lib/cn";

type FieldProps = {
  label: string;
  hint?: string;
  className?: string;
  /** Receives the id that ties the control to its label. */
  children: (id: string) => ReactNode;
};

export function Field({ label, hint, className, children }: FieldProps) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      {children(id)}
      {hint && <p className="mt-1.5 text-xs text-pretty text-muted">{hint}</p>}
    </div>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className={cn("text-sm text-pretty text-offline", children && "mt-3")}>
      {children}
    </p>
  );
}

type SwitchFieldProps = {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

export function SwitchField({ label, hint, checked, onChange }: SwitchFieldProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center gap-4 rounded-2xl border border-line px-4 py-3 text-left transition-colors duration-200 hover:bg-fill/60"
    >
      <span className="flex-1">
        <span className="block text-sm font-medium">{label}</span>
        <span className="mt-0.5 block text-xs text-pretty text-muted">{hint}</span>
      </span>
      <span
        aria-hidden
        className={cn(
          "h-6 w-10 shrink-0 rounded-full p-0.5 transition-colors duration-200",
          checked ? "bg-online" : "bg-foreground/15",
        )}
      >
        <span
          className={cn(
            "block size-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-snap",
            checked && "translate-x-4",
          )}
        />
      </span>
    </button>
  );
}
