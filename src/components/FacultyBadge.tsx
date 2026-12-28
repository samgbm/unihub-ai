import { cn } from "@/lib/cn";
import { facultyHue } from "@/lib/faculties";

export function FacultyBadge({ code, className }: { code: string; className?: string }) {
  return (
    <span
      style={facultyHue(code)}
      className={cn(
        "inline-flex h-6 shrink-0 items-center rounded-full bg-faculty px-2.5 text-xs font-semibold text-faculty",
        className,
      )}
    >
      {code}
    </span>
  );
}
