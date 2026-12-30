"use client";

import { Lock } from "lucide-react";
import { useMemo } from "react";
import type { DirectoryRecord } from "@/lib/directory";
import { facultyHue, facultyName } from "@/lib/faculties";
import { buildSpotlight } from "@/lib/spotlight";
import { cn } from "@/lib/cn";
import { Avatar } from "./Avatar";
import { bentoGrid, bentoTile, MetricTile } from "./BentoTile";
import { LockedArt } from "./LockedArt";
import { useLocale } from "./locale-provider";

type BentoSpotlightProps = {
  /** The whole campus, not the filtered list. Undefined while loading. */
  everyone?: DirectoryRecord[];
  onSelect: (personId: string) => void;
};

const heroSpan = "col-span-2 row-span-2 min-h-80 @4xl:min-h-0";
const stackedAvatar = "size-8 text-xs ring-2 ring-background";

export function BentoSpotlight({ everyone, onSelect }: BentoSpotlightProps) {
  const { locale, t } = useLocale();
  const spotlight = useMemo(() => everyone && buildSpotlight(everyone), [everyone]);

  if (spotlight === null) return null;
  if (!spotlight) {
    return (
      <div aria-hidden className={bentoGrid}>
        {[heroSpan, "min-h-40", "min-h-40", "col-span-2 min-h-40"].map((span, index) => (
          <div key={index} className={cn("animate-pulse rounded-3xl bg-fill", span)} />
        ))}
      </div>
    );
  }

  const { topMentor, otherMentors, pair, portfolios } = spotlight;
  const mentor = otherMentors[0] ?? topMentor;
  // Prefer someone the other tiles don't already open.
  const portfolio =
    portfolios.find((person) => person !== topMentor && person !== mentor) ?? portfolios[0];

  return (
    <section aria-label={t.spotlight.title} className={bentoGrid}>
      <button
        type="button"
        onClick={() => onSelect(topMentor.person_id)}
        style={facultyHue(topMentor.faculty_code)}
        className={cn(bentoTile, heroSpan, "flex flex-col bg-faculty p-6")}
      >
        <span className="text-sm font-medium text-faculty">{t.spotlight.topMentor}</span>
        <span className="mt-1 text-3xl font-semibold tracking-tight text-balance">
          {topMentor.first_name} {topMentor.last_name}
        </span>
        {/* People write their own bios, up to 500 characters, so the tile shows the start. */}
        <span className="mt-3 line-clamp-3 max-w-[46ch] text-base leading-snug">{topMentor.bio}</span>
        <span className="mt-auto flex items-end justify-between gap-4 pt-4 text-sm">
          <span className="min-w-0">
            <span className="block font-semibold">
              {t.directory.connections(topMentor.relationships.length)}
            </span>
            <span className="block text-pretty text-faculty">
              {facultyName(topMentor.faculty_code, locale, topMentor.faculty_name)}
            </span>
          </span>
          <Avatar
            person={topMentor}
            size={128}
            className="size-32 rounded-2xl bg-background/25 text-4xl"
          />
        </span>
      </button>

      <MetricTile
        value={spotlight.mentorCount}
        label={t.spotlight.mentors}
        hint={t.spotlight.mentorsHint(mentor.first_name)}
        onClick={() => onSelect(mentor.person_id)}
      >
        <span className="flex -space-x-2">
          {(otherMentors.length ? otherMentors : [topMentor]).slice(0, 4).map((person) => (
            <Avatar key={person.person_id} person={person} size={32} className={stackedAvatar} />
          ))}
        </span>
      </MetricTile>

      {pair && (
        <MetricTile
          value={spotlight.crossFacultyCount}
          label={t.spotlight.matches}
          hint={t.spotlight.matchesHint(pair.person.first_name, pair.peer.first_name)}
          onClick={() => onSelect(pair.person.person_id)}
        >
          <span className="flex -space-x-2">
            <Avatar person={pair.person} size={32} className={stackedAvatar} />
            <Avatar person={pair.peer} size={32} className={stackedAvatar} />
          </span>
        </MetricTile>
      )}

      {portfolio && (
        <MetricTile
          value={portfolios.length}
          label={t.spotlight.portfolios}
          hint={t.spotlight.portfoliosHint(portfolio.first_name)}
          onClick={() => onSelect(portfolio.person_id)}
          className={cn("col-span-2", !pair && "@4xl:col-span-1")}
        >
          <span aria-hidden className="absolute top-5 right-5 bottom-5 flex w-1/2 gap-2">
            {portfolios.slice(0, 3).map((person) => (
              <span key={person.person_id} className="relative flex-1 overflow-hidden rounded-xl">
                <LockedArt person={person} className="size-full" />
                <Lock className="absolute inset-0 m-auto size-4 text-black/60" />
              </span>
            ))}
          </span>
        </MetricTile>
      )}
    </section>
  );
}
