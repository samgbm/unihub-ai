"use client";

import { CloudOff, UserSearch, type LucideIcon } from "lucide-react";
import type { DirectoryRecord } from "@/lib/directory";
import { useLocale } from "./locale-provider";
import { StudentCard, StudentCardSkeleton } from "./StudentCard";

const SKELETONS = 9;

type StudentCardGridProps = {
  /** Undefined until the first response arrives. */
  students?: (DirectoryRecord & { matchReason?: string })[];
  failed: boolean;
  /** Showing Ask UniHub results, whose cards are taller. */
  matched?: boolean;
  onSelect: (personId: string) => void;
  onReset: () => void;
  onRetry: () => void;
};

type NoticeProps = {
  icon: LucideIcon;
  title: string;
  body: string;
  action: string;
  onAction: () => void;
};

function Notice({ icon: Icon, title, body, action, onAction }: NoticeProps) {
  return (
    <div className="grid min-h-80 place-items-center rounded-2xl border border-line p-8 text-center">
      <div>
        <Icon aria-hidden className="mx-auto size-8 text-muted" />
        <h3 className="mt-4 text-lg font-semibold tracking-tight">{title}</h3>
        <p className="mt-1 text-sm text-muted">{body}</p>
        <button
          type="button"
          onClick={onAction}
          className="mt-5 h-10 rounded-full bg-foreground px-5 text-sm font-semibold text-background transition-transform duration-200 active:scale-[0.98]"
        >
          {action}
        </button>
      </div>
    </div>
  );
}

export function StudentCardGrid({
  students,
  failed,
  matched,
  onSelect,
  onReset,
  onRetry,
}: StudentCardGridProps) {
  const { t } = useLocale();

  if (failed) {
    return (
      <Notice
        icon={CloudOff}
        title={t.directory.errorTitle}
        body={t.directory.errorBody}
        action={t.directory.retry}
        onAction={onRetry}
      />
    );
  }

  if (students?.length === 0) {
    return (
      <Notice
        icon={UserSearch}
        title={t.directory.emptyTitle}
        body={t.directory.emptyBody}
        action={t.filters.reset}
        onAction={onReset}
      />
    );
  }

  return (
    <div
      aria-busy={!students}
      className="grid gap-4 @2xl:grid-cols-2 @4xl:grid-cols-3"
    >
      {students
        ? students.map((person) => (
            <StudentCard key={person.person_id} person={person} onSelect={onSelect} />
          ))
        : Array.from({ length: SKELETONS }, (_, index) => (
            <StudentCardSkeleton key={index} matched={matched} />
          ))}
    </div>
  );
}
