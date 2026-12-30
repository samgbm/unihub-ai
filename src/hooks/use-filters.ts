"use client";

import {
  createSerializer,
  parseAsArrayOf,
  parseAsBoolean,
  parseAsStringLiteral,
  useQueryStates,
} from "nuqs";
import type { DirectoryRecord } from "@/lib/directory";
import {
  FACULTY_CODES,
  type FacultyCode,
  UNIVERSITY_CODES,
  type University,
  universityOf,
} from "@/lib/faculties";

export const STATUS_FILTERS = ["ACTIVE", "ALUMNI"] as const;
export type StatusFilter = (typeof STATUS_FILTERS)[number];

// Unknown values in a hand-edited URL are dropped instead of failing the request.
const parsers = {
  university: parseAsStringLiteral(UNIVERSITY_CODES),
  faculty: parseAsArrayOf(parseAsStringLiteral(FACULTY_CODES)).withDefault([]),
  status: parseAsStringLiteral(STATUS_FILTERS),
  mentor: parseAsBoolean.withDefault(false),
};

const serialize = createSerializer(parsers);

/** Sidebar filters, stored in the page URL. `search` is the matching API query string. */
export function useFilters() {
  const [filters, setFilters] = useQueryStates(parsers);
  const { faculty, status, mentor } = filters;
  // Links from before there was a university filter name only the faculty.
  const university = filters.university ?? (faculty[0] ? universityOf(faculty[0]) : null);

  return {
    university,
    faculty,
    status,
    mentor,
    search: serialize(filters),
    /** Same rules as the API, for showing a result before its response arrives. */
    matches: (person: DirectoryRecord) =>
      (filters.university === null || person.university_code === filters.university) &&
      (faculty.length === 0 || faculty.some((code) => code === person.faculty_code)) &&
      (status === null || person.academic_status === status) &&
      (!mentor || person.open_to_mentor),
    isFiltered: university !== null || faculty.length > 0 || status !== null || mentor,
    // Faculties belong to one university, so changing it clears them.
    setUniversity: (next: University | null) => setFilters({ university: next, faculty: null }),
    // Rebuilt in list order, so the same selection always produces the same URL.
    toggleFaculty: (code: FacultyCode) =>
      setFilters({
        faculty: FACULTY_CODES.filter((item) => faculty.includes(item) !== (item === code)),
      }),
    setStatus: (next: StatusFilter | null) => setFilters({ status: next }),
    toggleMentor: () => setFilters({ mentor: !mentor }),
    reset: () => setFilters(null),
  };
}

export type Filters = ReturnType<typeof useFilters>;
