"use client";

import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useState } from "react";
import type { Filters } from "@/hooks/use-filters";
import { cn } from "@/lib/cn";
import { FilterPanel } from "./FilterPanel";
import { RailIcon, railLabel } from "./FilterSection";
import { useLocale } from "./locale-provider";
import { SlideOver } from "./SlideOver";

type FilterSidebarProps = {
  filters: Filters;
  /** Undefined while the directory is loading. */
  resultCount?: number;
  mobileOpen: boolean;
  onMobileClose: () => void;
};

/** Left rail on desktop (260px, or a 64px icon strip) and a slide-over drawer on mobile. */
export function FilterSidebar({
  filters,
  resultCount,
  mobileOpen,
  onMobileClose,
}: FilterSidebarProps) {
  const [expanded, setExpanded] = useState(true);
  const { t } = useLocale();
  const toggleLabel = expanded ? t.filters.collapse : t.filters.expand;

  return (
    <>
      <aside
        aria-label={t.filters.title}
        className={cn(
          "sticky top-14 hidden h-[calc(100dvh-3.5rem-1px)] shrink-0 overflow-x-hidden overflow-y-auto border-r border-line px-3 py-3 [scrollbar-width:none] lg:block",
          "transition-[width] duration-200 ease-drawer",
          expanded ? "w-[260px]" : "w-16",
        )}
      >
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={toggleLabel}
          title={toggleLabel}
          onClick={() => setExpanded(!expanded)}
          className="mb-1 flex h-10 w-full items-center overflow-hidden rounded-xl text-left -outline-offset-2 transition-colors duration-200 hover:bg-foreground/5"
        >
          <RailIcon icon={expanded ? PanelLeftClose : PanelLeftOpen} />
          <span
            aria-hidden
            className={cn(railLabel(expanded), "text-base font-semibold tracking-tight")}
          >
            {t.filters.title}
          </span>
        </button>
        <FilterPanel filters={filters} expanded={expanded} onExpand={() => setExpanded(true)} />
      </aside>

      <SlideOver
        open={mobileOpen}
        onClose={onMobileClose}
        side="left"
        label={t.filters.title}
        className="max-w-[300px]"
      >
        <div className="flex h-full flex-col">
          <h2 className="px-5 pt-4 pb-3 text-lg font-semibold tracking-tight">{t.filters.title}</h2>
          <div className="flex-1 overflow-y-auto px-3 [&>div]:w-full">
            <FilterPanel filters={filters} />
          </div>
          <div className="border-t border-line p-4">
            <button
              type="button"
              onClick={onMobileClose}
              className="h-11 w-full rounded-full bg-foreground text-sm font-semibold text-background transition-transform duration-200 active:scale-[0.98]"
            >
              {resultCount === undefined ? t.close : t.filters.show(resultCount)}
            </button>
          </div>
        </div>
      </SlideOver>
    </>
  );
}
