// No Zod here: the browser needs these limits and types, not the validators.
import type { University } from "./faculties";

export const ACADEMIC_STATUSES = ["ACTIVE", "EXCHANGE", "ON_LEAVE", "ALUMNI"] as const;
export const PURPOSES = ["MENTOR", "TEAMMATE", "CLUB_PEER"] as const;
export const PLATFORMS = ["GITHUB", "LINKEDIN", "BEHANCE"] as const;
export const DAILY_CREDITS = 5;
export const LIMITS = { bio: 500, message: 280, skill: 40, skills: 15, title: 280, portfolio: 12 };
/** Photos pass through our API. The browser shrinks them well below this first. */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
/** Clips go straight to storage, whose bucket enforces the same size and types. */
export const MAX_CLIP_BYTES = 20 * 1024 * 1024;
export const MAX_CLIP_SECONDS = 60;
export const CLIP_TYPES = ["video/mp4", "video/webm"] as const;

/** Every `error` value an account route can answer with. Each has a message in i18n. */
export const ERROR_CODES = [
  "SIGN_IN_REQUIRED", "NOT_ELIGIBLE", "PROFILE_REQUIRED", "INVALID_PROFILE", "INVALID_REQUEST",
  "ALREADY_REQUESTED", "NO_CREDITS", "NOT_FOUND", "INVALID_MEDIA", "MEDIA_LIMIT",
  "INVALID_EMAIL", "EMAIL_RATE_LIMIT", "EMAIL_UNAVAILABLE", "UNAVAILABLE",
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export type AcademicStatus = (typeof ACADEMIC_STATUSES)[number];
export type Purpose = (typeof PURPOSES)[number];
export type Platform = (typeof PLATFORMS)[number];

export type PortfolioItem = {
  media_id: string;
  /** The caption. Any #hashtags in it become tags. */
  title: string;
  kind: "IMAGE" | "VIDEO";
  url: string;
};

export type ProfileInput = {
  first_name: string;
  last_name: string;
  phone_number: string | null;
  is_public: boolean;
  faculty_code: string;
  academic_status: AcademicStatus;
  enrollment_year: number;
  bio: string;
  skills: string[];
  open_to_mentor: boolean;
  links: Partial<Record<Platform, string>>;
};

export type MyProfile = ProfileInput & {
  person_id: string;
  avatar_url: string | null;
  portfolio: PortfolioItem[];
};

export type Account = {
  email: string;
  /** Null when the address is not at a listed university. */
  university_code: University | null;
  is_admin: boolean;
  credits_left: number;
  person: MyProfile | null;
};

export type Connection = {
  request_id: string;
  direction: "OUTGOING" | "INCOMING";
  status: "PENDING" | "APPROVED" | "DECLINED";
  purpose: Purpose;
  message: string;
  created_at: string;
  peer: {
    person_id: string;
    first_name: string;
    last_name: string;
    avatar_url: string | null;
    faculty_code: string;
    university_code: University;
    is_dummy: boolean;
  };
};

/** The fields consent unlocks. */
export type UnmaskedContact = {
  person_id: string;
  email: string;
  phone_number: string | null;
  portfolio: PortfolioItem[];
  is_unmasked: true;
};

export type MeResponse = { account: Account | null; connections: Connection[] };
export type UnmaskResponse = {
  request_id: string;
  status: Connection["status"];
  unmasked: UnmaskedContact | null;
};
