import { cn } from "@/lib/cn";

export function SkillPills({ skills, className }: { skills: string[]; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)}>
      {skills.map((skill) => (
        <li
          key={skill}
          className="flex h-6 items-center rounded-full border border-line px-2.5 text-xs whitespace-nowrap"
        >
          {skill}
        </li>
      ))}
    </ul>
  );
}
