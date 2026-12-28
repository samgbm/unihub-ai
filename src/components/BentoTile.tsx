import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export const bentoGrid = "grid grid-cols-2 gap-4 @4xl:h-[22rem] @4xl:grid-cols-4 @4xl:grid-rows-2";

export const bentoTile =
  "relative overflow-hidden rounded-3xl border border-line text-left transition-[border-color,transform] duration-200 enabled:hover:border-foreground/25 enabled:active:scale-[0.99]";

type MetricTileProps = {
  value: number;
  label: string;
  /** Says whose profile the tile opens. */
  hint: string;
  onClick: () => void;
  className?: string;
  children: ReactNode;
};

export function MetricTile({ value, label, hint, onClick, className, children }: MetricTileProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(bentoTile, "flex min-h-40 flex-col justify-between gap-3 bg-fill/60 p-5", className)}
    >
      <span className="block">
        <span className="block text-3xl font-semibold tracking-tight tabular-nums">{value}</span>
        <span className="block text-sm font-medium text-balance">{label}</span>
      </span>
      <span className="flex max-w-full min-w-0 flex-col gap-2">
        {children}
        <span className="truncate text-sm text-muted">{hint}</span>
      </span>
    </button>
  );
}
