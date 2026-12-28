import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Icon column shared by every rail row, so icons hold still while the rail resizes. */
export function RailIcon({ icon: Icon, active }: { icon: LucideIcon; active?: boolean }) {
  return (
    <span className="relative grid size-10 shrink-0 place-items-center">
      <Icon
        aria-hidden
        className={cn("size-5 transition-colors duration-200", active ? "text-accent" : "text-muted")}
      />
      <span
        aria-hidden
        className={cn(
          "absolute top-1.5 right-1.5 size-2 rounded-full bg-accent transition-opacity duration-200",
          !active && "opacity-0",
        )}
      />
    </span>
  );
}

/** Rail text fades out as the rail closes; clipping alone would leave its first letter. */
export const railLabel = (expanded: boolean) =>
  cn("pl-1 transition-opacity duration-200", !expanded && "opacity-0");

type FilterSectionProps = {
  icon: LucideIcon;
  label: string;
  active: boolean;
  expanded: boolean;
  onExpand: () => void;
  children: ReactNode;
};

/** A titled group of filters. In the collapsed rail only its icon shows, and expands the rail. */
export function FilterSection({
  icon,
  label,
  active,
  expanded,
  onExpand,
  children,
}: FilterSectionProps) {
  return (
    <section aria-label={label} className="relative">
      <div className="flex h-10 items-center">
        <RailIcon icon={icon} active={active} />
        <h3
          aria-hidden={!expanded}
          className={cn(railLabel(expanded), "text-sm font-semibold whitespace-nowrap")}
        >
          {label}
        </h3>
      </div>
      {!expanded && (
        <button
          type="button"
          onClick={onExpand}
          aria-label={label}
          title={label}
          className="absolute inset-x-0 top-0 h-10 rounded-xl -outline-offset-2 transition-colors duration-200 hover:bg-foreground/5"
        />
      )}
      <div
        inert={!expanded}
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-200 ease-drawer",
          expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0",
        )}
      >
        <div className="overflow-hidden">{children}</div>
      </div>
    </section>
  );
}
