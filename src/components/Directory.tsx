"use client";

import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { useDirectory } from "@/hooks/use-directory";
import { useFilters } from "@/hooks/use-filters";
import { BentoSpotlight } from "./BentoSpotlight";
import { FilterSidebar } from "./FilterSidebar";
import { Hero } from "./hero";
import { useLocale } from "./locale-provider";
import { ProfileDrawer } from "./ProfileDrawer";
import { StudentCardGrid } from "./StudentCardGrid";

export function Directory() {
  const { t } = useLocale();
  const filters = useFilters();
  const directory = useDirectory(filters);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [profile, setProfile] = useState<{ id: string; open: boolean }>();

  const { everyone, students } = directory;
  const person = [...(everyone ?? []), ...(students ?? [])].find(
    (candidate) => candidate.person_id === profile?.id,
  );
  const openProfile = (id: string) => setProfile({ id, open: true });

  return (
    <div className="flex">
      <FilterSidebar
        filters={filters}
        resultCount={students?.length}
        mobileOpen={filtersOpen}
        onMobileClose={() => setFiltersOpen(false)}
      />

      <main className="min-w-0 flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="@container mx-auto max-w-6xl">
          <Hero />
          {!directory.everyoneFailed && (
            <div className="mt-6">
              <BentoSpotlight everyone={everyone} onSelect={openProfile} />
            </div>
          )}

          <div className="mt-8 mb-4 flex h-10 items-center gap-3">
            <h2 className="text-xl font-semibold tracking-tight">{t.directory.title}</h2>
            <p role="status" className="text-sm text-muted">
              {students ? t.directory.count(students.length) : (
                <span className="sr-only">{!directory.failed && t.directory.loading}</span>
              )}
            </p>
            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              className="relative ml-auto flex h-10 items-center gap-2 rounded-full border border-line px-4 text-sm font-medium transition-colors duration-200 hover:bg-fill lg:hidden"
            >
              <SlidersHorizontal aria-hidden className="size-4" />
              {t.filters.title}
              {filters.isFiltered && (
                <span aria-hidden className="absolute top-0 right-1 size-2.5 rounded-full bg-accent" />
              )}
            </button>
          </div>

          <StudentCardGrid
            students={students}
            failed={directory.failed}
            onSelect={openProfile}
            onReset={filters.reset}
            onRetry={directory.retry}
          />
        </div>
      </main>

      <ProfileDrawer
        person={person}
        open={Boolean(profile?.open && person)}
        onClose={() => setProfile((current) => current && { ...current, open: false })}
        onSelect={openProfile}
      />
    </div>
  );
}
