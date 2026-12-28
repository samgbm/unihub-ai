import { z } from "zod";

export const ACADEMIC_STATUSES = ["ACTIVE", "EXCHANGE", "ON_LEAVE", "ALUMNI"] as const;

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
      .pipe(z.array(z.string().regex(/^[A-Z]{2,10}$/)).max(20)),
  ),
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
  masked_phone: z.string().regex(/^\*{3}-\*{3}-.{4}$/).nullable(),
  is_unmasked: z.literal(false),
  relationships: z.array(relationshipSchema),
  // https only, so a stored value can never become a javascript: link.
  social_links: z.array(
    z.object({ platform: z.string(), url: z.url({ protocol: /^https$/ }) }),
  ),
  locked_media: z.array(z.enum(["PHOTO", "PORTFOLIO"])),
});

export type DirectoryRecord = z.infer<typeof directoryRecordSchema>;
export type Relationship = z.infer<typeof relationshipSchema>;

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
