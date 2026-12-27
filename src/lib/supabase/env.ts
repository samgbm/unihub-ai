import { z } from "zod";
import { logger } from "@/lib/logger";

const publicSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
});

const serviceSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
});

/** Supabase env vars are missing or malformed. Names the variables, never values. */
export class SupabaseConfigError extends Error {
  override name = "SupabaseConfigError";
}

function parse<T>(schema: z.ZodType<T>, source: Record<string, string | undefined>): T {
  const result = schema.safeParse(source);
  if (result.success) return result.data;

  const variables = result.error.issues.map((issue) => issue.path.join("."));
  logger.error("Supabase environment is not configured", {
    route: "supabase/env",
    durationMs: 0,
    variables,
  });
  throw new SupabaseConfigError(`Missing or invalid: ${variables.join(", ")}`);
}

// NEXT_PUBLIC_ vars must be referenced literally for Next to inline them in the browser.
export const readPublicEnv = () =>
  parse(publicSchema, {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });

/** Server only. */
export const readServiceEnv = () =>
  parse(serviceSchema, {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  });
