"use client";

import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { useAsk } from "@/hooks/use-ask";
import { useDirectory } from "@/hooks/use-directory";
import { useFilters } from "@/hooks/use-filters";
import { useAccount } from "./AccountProvider";
import { AskUniHubBar } from "./AskUniHubBar";
import { BentoSpotlight } from "./BentoSpotlight";
import { FilterSidebar } from "./FilterSidebar";
import { Hero } from "./hero";
import { useLocale } from "./locale-provider";
import { ProfileDrawer } from "./ProfileDrawer";
import { StudentCardGrid } from "./StudentCardGrid";
import { VisitorNotice } from "./VisitorNotice";

export function Directory() {
  const { t } = useLocale();
  const filters = useFilters();
  const { version, profile, openProfile, closeProfile } = useAccount();
  const directory = useDirectory(filters, version);
  // Each question starts from a clean sidebar. Filters set afterwards narrow its results.
  const ask = useAsk(filters.reset);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const { everyone } = directory;
  const asking = ask.status !== "idle";
  const students = asking ? ask.answer?.results.filter(filters.matches) : directory.students;
  const failed = asking ? ask.status === "error" : directory.failed;
  const person = [...(everyone ?? []), ...(students ?? [])].find(
    (candidate) => candidate.person_id === profile?.id,
  );
  // Nobody is listed at all, which is different from filters that match nobody.
  const empty = everyone?.length === 0;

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
          <AskUniHubBar ask={ask} />
          {!asking && !directory.everyoneFailed && (
            <div className="mt-6">
              <BentoSpotlight everyone={everyone} onSelect={openProfile} />
            </div>
          )}

          <div className="mt-8 mb-4 flex h-10 items-center gap-3">
            <h2 className="text-xl font-semibold tracking-tight">{t.directory.title}</h2>
            <p role="status" className="text-sm text-muted">
              {students ? t.directory.count(students.length) : (
                <span className="sr-only">{!failed && (asking ? t.ask.working : t.directory.loading)}</span>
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

          {!failed && everyone && <VisitorNotice empty={empty} />}
          {!empty && (
            <StudentCardGrid
              students={students}
              failed={failed}
              matched={asking}
              onSelect={openProfile}
              onReset={() => {
                ask.clear();
                filters.reset();
              }}
              onRetry={asking ? ask.retry : directory.retry}
            />
          )}
        </div>
      </main>

      <ProfileDrawer
        person={person}
        open={Boolean(profile?.open && person)}
        onClose={closeProfile}
        onSelect={openProfile}
      />
    </div>
  );
}
