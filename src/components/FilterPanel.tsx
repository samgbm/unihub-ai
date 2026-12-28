"use client";

import { GraduationCap, HeartHandshake, RotateCcw, School } from "lucide-react";
import { STATUS_FILTERS, type Filters } from "@/hooks/use-filters";
import { cn } from "@/lib/cn";
import { FACULTY_CODES, facultyNames } from "@/lib/faculties";
import { FilterSection, RailIcon, railLabel } from "./FilterSection";
import { useLocale } from "./locale-provider";

type FilterPanelProps = { filters: Filters; expanded?: boolean; onExpand?: () => void };

const row =
  "flex h-10 w-full items-center rounded-xl text-left text-sm whitespace-nowrap -outline-offset-2 transition-[background-color,opacity] duration-200";

/** The filter controls, shared by the desktop rail and the mobile drawer. */
export function FilterPanel({ filters, expanded = true, onExpand = () => {} }: FilterPanelProps) {
  const { locale, t } = useLocale();
  const section = { expanded, onExpand };

  return (
    // Fixed at the expanded width: the rail clips it, so nothing reflows mid-transition.
    <div className="w-[235px] space-y-1">
      <FilterSection
        icon={School}
        label={t.filters.faculty}
        active={filters.faculty.length > 0}
        {...section}
      >
        {FACULTY_CODES.map((code) => (
          <label
            key={code}
            title={facultyNames[code][locale]}
            className="flex h-8 cursor-pointer items-center rounded-lg pr-2 text-sm transition-colors duration-200 hover:bg-foreground/5"
          >
            <span className="grid w-10 shrink-0 place-items-center">
              <input
                type="checkbox"
                checked={filters.faculty.includes(code)}
                onChange={() => filters.toggleFaculty(code)}
                className="size-4 cursor-pointer accent-accent"
              />
            </span>
            <span className="w-16 shrink-0 pl-1 font-medium">{code}</span>
            <span className="truncate text-xs text-muted">{facultyNames[code][locale]}</span>
          </label>
        ))}
      </FilterSection>

      <FilterSection
        icon={GraduationCap}
        label={t.filters.status}
        active={filters.status !== null}
        {...section}
      >
        <div className="my-1 ml-2 flex rounded-full bg-fill p-0.5">
          {([null, ...STATUS_FILTERS] as const).map((status) => (
            <button
              key={status ?? "any"}
              type="button"
              aria-pressed={filters.status === status}
              onClick={() => filters.setStatus(status)}
              className="h-8 flex-1 rounded-full text-xs font-medium text-muted -outline-offset-2 transition-colors duration-200 hover:text-foreground aria-pressed:bg-raised aria-pressed:text-foreground aria-pressed:shadow-sm"
            >
              {t.filters[status ?? "any"]}
            </button>
          ))}
        </div>
      </FilterSection>

      <button
        type="button"
        role="switch"
        aria-checked={filters.mentor}
        title={expanded ? undefined : t.filters.mentor}
        onClick={filters.toggleMentor}
        className={cn(row, "hover:bg-foreground/5")}
      >
        <RailIcon icon={HeartHandshake} active={filters.mentor} />
        <span className={cn(railLabel(expanded), "flex-1 truncate font-semibold")}>{t.filters.mentor}</span>
        <span
          aria-hidden
          className={cn(
            "mr-2 h-6 w-10 shrink-0 rounded-full p-0.5 transition-colors duration-200",
            filters.mentor ? "bg-online" : "bg-foreground/15",
          )}
        >
          <span
            className={cn(
              "block size-5 rounded-full bg-white shadow-sm transition-transform duration-200",
              filters.mentor && "translate-x-4",
            )}
          />
        </span>
      </button>

      <button
        type="button"
        disabled={!filters.isFiltered}
        title={expanded ? undefined : t.filters.reset}
        onClick={filters.reset}
        className={cn(row, "enabled:hover:bg-foreground/5 disabled:opacity-40")}
      >
        <RailIcon icon={RotateCcw} />
        <span className={cn(railLabel(expanded), "font-medium")}>{t.filters.reset}</span>
      </button>
    </div>
  );
}
