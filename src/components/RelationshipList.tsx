"use client";

import type { Relationship } from "@/lib/directory";
import { Avatar } from "./Avatar";
import { FacultyBadge } from "./FacultyBadge";
import { useLocale } from "./locale-provider";

type RelationshipListProps = {
  relationships: Relationship[];
  onSelect: (personId: string) => void;
};

/** The person's side of the graph. Each row opens that peer's profile. */
export function RelationshipList({ relationships, onSelect }: RelationshipListProps) {
  const { t } = useLocale();

  if (relationships.length === 0) {
    return <p className="text-sm text-muted">{t.profile.noRelationships}</p>;
  }

  return (
    <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
      {relationships.map((peer) => (
        <li key={`${peer.person_id}-${peer.kind}`}>
          <button
            type="button"
            onClick={() => onSelect(peer.person_id)}
            className="flex w-full items-center gap-3 px-4 py-2.5 text-left -outline-offset-2 transition-colors duration-200 hover:bg-foreground/5"
          >
            <Avatar person={peer} size={36} className="size-9 text-xs" />
            <span className="min-w-0 flex-1 text-sm">
              <span className="block truncate font-medium">
                {peer.first_name} {peer.last_name}
              </span>
              <span className="block text-muted">{t.profile.kinds[peer.kind]}</span>
            </span>
            <FacultyBadge code={peer.faculty_code} />
          </button>
        </li>
      ))}
    </ul>
  );
}
