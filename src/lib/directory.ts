import { z } from "zod";
import { ACADEMIC_STATUSES } from "./account";
import { UNIVERSITY_CODES } from "./faculties";

// `?faculty=` means "no filter", the same as omitting it.
const param = <T extends z.ZodType>(schema: T) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    schema.optional(),
  );

export const directoryQuerySchema = z.object({
  // Comma-separated, matching the format nuqs writes to the page URL.
  faculty: param(
    z
      .string()
      .toUpperCase()
      .transform((value) => value.split(",").map((code) => code.trim()))
      .pipe(z.array(z.string().regex(/^[A-Z]{2,10}(-[A-Z]{2})?$/)).max(50)),
  ),
  university: param(z.string().trim().toUpperCase().pipe(z.enum(UNIVERSITY_CODES))),
  status: param(z.string().trim().toUpperCase().pipe(z.enum(ACADEMIC_STATUSES))),
  mentor: param(z.stringbool()),
  q: param(z.string().trim().max(100)),
});

const relationshipSchema = z.object({
  person_id: z.string(),
  first_name: z.string(),
  last_name: z.string(),
  avatar_url: z.string().nullable(),
  faculty_code: z.string(),
  /** What this peer is to the person whose record it sits on. */
  kind: z.enum(["MENTOR", "MENTEE", "TEAMMATE", "CLUB_PEER"]),
});

/**
 * One directory entry as the API may return it. This is the second line of defence
 * behind v_directory_masked: unknown keys are stripped, and a contact value that is
 * not masked fails validation instead of being served.
 */
export const directoryRecordSchema = z.object({
  person_id: z.string(),
  first_name: z.string(),
  last_name: z.string(),
  university_code: z.enum(UNIVERSITY_CODES),
  faculty_code: z.string(),
  faculty_name: z.string(),
  academic_status: z.enum(ACADEMIC_STATUSES),
  enrollment_year: z.number(),
  bio: z.string(),
  skills: z.array(z.string()),
  open_to_mentor: z.boolean(),
  is_featured: z.boolean(),
  avatar_url: z.string().nullable(),
  masked_email: z.string().regex(/^[^@]\*{3}@[^@]+$/),
  masked_phone: z.string().regex(/^\*{3}-\*{3}-\d{4}$/).nullable(),
  is_unmasked: z.literal(false),
  relationships: z.array(relationshipSchema),
  // https only, so a stored value can never become a javascript: link.
  social_links: z.array(
    z.object({ platform: z.string(), url: z.url({ protocol: /^https$/ }) }),
  ),
  locked_media: z.array(z.enum(["PHOTO", "PORTFOLIO"])),
  is_dummy: z.boolean(),
});

export type DirectoryRecord = z.infer<typeof directoryRecordSchema>;
export type Relationship = z.infer<typeof relationshipSchema>;

// Named explicitly so a column added to the view is never served by accident.
export const DIRECTORY_COLUMNS =
  "person_id, first_name, last_name, university_code, faculty_code, faculty_name, academic_status, enrollment_year, bio, skills, open_to_mentor, is_featured, avatar_url, masked_email, masked_phone, is_unmasked, relationships, social_links, locked_media, is_dummy";

/** Validates rows from the view. Throws if any row breaks the masking contract. */
export function parseDirectoryRows(data: unknown): DirectoryRecord[] {
  const records = z.array(directoryRecordSchema).safeParse(data);
  if (records.success) return records.data;

  // Name field paths only: the rejected values could be raw PII.
  const paths = records.error.issues.map((issue) => issue.path.join("."));
  throw new Error(`Rows failed the masking contract at ${paths.join(", ")}`);
}

/**
 * Splits free text into accent-folded terms matching the view's search_text column.
 * LIKE wildcards count as separators, so callers cannot inject patterns.
 */
export function toSearchTerms(q = "") {
  return q
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[\s%_*\\]+/)
    .filter(Boolean);
}
