"use client";

import { ArrowUpRight, BadgeCheck } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import type { DirectoryRecord } from "@/lib/directory";
import { facultyName } from "@/lib/faculties";
import { Avatar } from "./Avatar";
import { FacultyBadge } from "./FacultyBadge";
import { LockedMedia } from "./LockedMedia";
import { useLocale } from "./locale-provider";
import { MaskedValue } from "./MaskedValue";
import { RelationshipList } from "./RelationshipList";
import { SkillPills } from "./SkillPills";
import { SlideOver } from "./SlideOver";

type ProfileDrawerProps = {
  /** Stays set while the drawer slides out, so the content doesn't vanish first. */
  person?: DirectoryRecord;
  open: boolean;
  onClose: () => void;
  onSelect: (personId: string) => void;
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-7">
      <h3 className="mb-2.5 text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function Profile({ person, onSelect }: { person: DirectoryRecord; onSelect: (id: string) => void }) {
  const { locale, t } = useLocale();
  const heading = useRef<HTMLHeadingElement>(null);

  // Following a connection swaps the profile, so move focus to the new name. On first
  // open the dialog is still hidden here, and the browser focuses the close button.
  useEffect(() => heading.current?.focus(), []);

  return (
    <div className="h-full overflow-y-auto overscroll-contain px-6 pt-8 pb-10">
      <Avatar person={person} size={96} className="size-24 text-3xl" />
      <h2
        ref={heading}
        tabIndex={-1}
        className="mt-4 text-2xl font-semibold tracking-tight outline-none"
      >
        {person.first_name} {person.last_name}
      </h2>
      <div className="mt-2 flex items-center gap-2 text-sm">
        <FacultyBadge code={person.faculty_code} />
        <span className="text-pretty text-muted">
          {facultyName(person.faculty_code, locale, person.faculty_name)}
        </span>
      </div>
      <div className="mt-4 flex items-center gap-3 rounded-2xl border border-line px-4 py-3 text-sm">
        <BadgeCheck aria-hidden className="size-5 shrink-0 text-accent" />
        <p>
          <span className="block font-semibold">{t.academicStatus[person.academic_status]}</span>
          <span className="block text-muted">{t.profile.verified}</span>
        </p>
        <p className="ml-auto text-right text-muted">{t.profile.since(person.enrollment_year)}</p>
      </div>
      <p className="mt-5 text-base leading-relaxed text-pretty">{person.bio}</p>

      <Section title={t.profile.skills}>
        <SkillPills skills={person.skills} />
      </Section>
      <Section title={t.profile.contact}>
        <div className="space-y-1.5">
          <MaskedValue label={t.directory.maskedEmail} value={person.masked_email} />
          {person.masked_phone && (
            <MaskedValue label={t.directory.maskedPhone} value={person.masked_phone} />
          )}
        </div>
      </Section>
      {person.locked_media.length > 0 && (
        <Section title={t.profile.media}>
          <LockedMedia person={person} />
        </Section>
      )}
      <Section title={t.profile.relationships}>
        <RelationshipList relationships={person.relationships} onSelect={onSelect} />
      </Section>
      {person.social_links.length > 0 && (
        <Section title={t.profile.links}>
          <ul className="flex flex-wrap gap-2">
            {person.social_links.map(({ platform, url }) => (
              <li key={platform}>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-9 items-center gap-1.5 rounded-full border border-line px-3.5 text-sm font-medium transition-colors duration-200 hover:bg-fill"
                >
                  {platform}
                  <ArrowUpRight aria-hidden className="size-3.5 text-muted" />
                </a>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}

export function ProfileDrawer({ person, open, onClose, onSelect }: ProfileDrawerProps) {
  return (
    <SlideOver
      open={open}
      onClose={onClose}
      side="right"
      label={person ? `${person.first_name} ${person.last_name}` : ""}
      className="max-w-[440px]"
    >
      {person && <Profile key={person.person_id} person={person} onSelect={onSelect} />}
    </SlideOver>
  );
}
