import { z } from "zod";

// A copied .env.example yields empty strings; treat those as unset.
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

// Everything is optional until the increment that needs it lands.
const envSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: optional(z.url()),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: optional(z.string()),
  SUPABASE_SERVICE_ROLE_KEY: optional(z.string()),
  ANTHROPIC_API_KEY: optional(z.string()),
});

/** Validates server env vars. Issues name the variable, never its value. */
export function validateEnv(source: Record<string, string | undefined> = process.env) {
  const result = envSchema.safeParse(source);
  return result.success
    ? { ok: true as const, env: result.data }
    : {
        ok: false as const,
        issues: result.error.issues.map(
          (issue) => `${issue.path.join(".")}: ${issue.message}`,
        ),
      };
}
