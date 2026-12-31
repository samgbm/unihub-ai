import { z } from "zod";
import { ACADEMIC_STATUSES, CLIP_TYPES, LIMITS, MAX_CLIP_BYTES, PURPOSES, type ProfileInput } from "./account";

const name = z.string().trim().min(1).max(60).regex(/^[^<>@\p{Cc}]+$/u);
const handle = z.string().trim().regex(/^[A-Za-z0-9._%-]{0,100}$/);

/** The database checks all of this again, because its functions can be called directly. */
export const profileInputSchema: z.ZodType<ProfileInput> = z.object({
  first_name: name,
  last_name: name,
  phone_number: z.string().trim().regex(/^\+?[0-9][0-9 ()-]{8,20}[0-9]$/).nullable(),
  is_public: z.boolean(),
  faculty_code: z.string().max(10),
  academic_status: z.enum(ACADEMIC_STATUSES),
  enrollment_year: z.int().min(1950).max(new Date().getFullYear() + 1),
  bio: z.string().trim().max(LIMITS.bio),
  skills: z
    .array(z.string().trim().min(1).max(LIMITS.skill).regex(/^[^<>{}"\\\p{Cc}]+$/u))
    .max(LIMITS.skills),
  open_to_mentor: z.boolean(),
  links: z.object({ GITHUB: handle, LINKEDIN: handle, BEHANCE: handle }).partial(),
});

export const unmaskRequestSchema = z.object({
  targetId: z.uuid(),
  purpose: z.enum(PURPOSES),
  message: z.string().trim().max(LIMITS.message).default(""),
});

export const unmaskAnswerSchema = z.object({
  requestId: z.uuid(),
  action: z.enum(["APPROVE", "DECLINE"]),
});

export const mediaFormSchema = z.object({
  file: z.instanceof(Blob),
  type: z.enum(["PHOTO", "PORTFOLIO"]),
  title: z.string().trim().max(LIMITS.title).default(""),
});

const caption = z.string().trim().max(LIMITS.title).regex(/^\P{Cc}*$/u);

export const captionSchema = z.object({ id: z.uuid(), title: caption });

export const clipStartSchema = z.object({
  type: z.enum(CLIP_TYPES),
  size: z.int().positive().max(MAX_CLIP_BYTES),
});

export const clipFinishSchema = z.object({ id: z.uuid(), title: caption.default("") });
