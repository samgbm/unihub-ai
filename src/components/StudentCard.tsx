"use client";

import { Users } from "lucide-react";
import type { DirectoryRecord } from "@/lib/directory";
import { Avatar } from "./Avatar";
import { FacultyBadge } from "./FacultyBadge";
import { useLocale } from "./locale-provider";
import { MaskedValue } from "./MaskedValue";
import { SkillPills } from "./SkillPills";

const frame = "flex h-60 flex-col rounded-2xl border border-line p-5";

type StudentCardProps = { person: DirectoryRecord; onSelect: (personId: string) => void };

export function StudentCard({ person, onSelect }: StudentCardProps) {
  const { t } = useLocale();

  return (
    <article
      className={`${frame} relative bg-background transition-[background-color,border-color] duration-200 hover:border-foreground/20 hover:bg-fill/40`}
    >
      <div className="flex items-center gap-3">
        <Avatar person={person} size={48} className="size-12" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold tracking-tight">
            {/* The ::after covers the card, so all of it is clickable with one tab stop. */}
            <button
              type="button"
              onClick={() => onSelect(person.person_id)}
              className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-(--focus)"
            >
              {person.first_name} {person.last_name}
            </button>
          </h3>
          <p className="truncate text-sm text-muted">{t.academicStatus[person.academic_status]}</p>
        </div>
        <FacultyBadge code={person.faculty_code} className="self-start" />
      </div>
      <p className="mt-4 line-clamp-2 text-sm leading-relaxed">{person.bio}</p>
      {/* One row only, to keep every card the same height. The drawer lists them all. */}
      <SkillPills skills={person.skills} className="mt-4 h-6 overflow-hidden" />
      <div className="mt-auto flex items-center justify-between gap-3">
        <MaskedValue label={t.directory.maskedEmail} value={person.masked_email} />
        <p className="flex shrink-0 items-center gap-1.5 text-sm text-muted">
          <Users aria-hidden className="size-3.5" />
          <span aria-hidden>{person.relationships.length}</span>
          <span className="sr-only">{t.directory.connections(person.relationships.length)}</span>
        </p>
      </div>
    </article>
  );
}

export function StudentCardSkeleton() {
  return (
    <div aria-hidden className={`${frame} animate-pulse`}>
      <div className="flex items-center gap-3">
        <div className="size-12 rounded-full bg-fill" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-3/5 rounded bg-fill" />
          <div className="h-3 w-2/5 rounded bg-fill" />
        </div>
      </div>
      <div className="mt-5 h-3 rounded bg-fill" />
      <div className="mt-3 h-3 w-4/5 rounded bg-fill" />
      <div className="mt-5 h-6 w-3/4 rounded-full bg-fill" />
      <div className="mt-auto h-3 w-1/2 rounded bg-fill" />
    </div>
  );
}
