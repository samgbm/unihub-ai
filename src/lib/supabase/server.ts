import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
// Also makes importing this module from a Client Component a build error.
import { cookies } from "next/headers";
import type { Database } from "./database.types";
import { readPublicEnv, readServiceEnv } from "./env";

/**
 * Request-scoped client using the public key and the caller's session cookies.
 * Public routes must use this one, so the database itself enforces masking.
 */
export async function createClient() {
  const env = readPublicEnv();
  const cookieStore = await cookies();

  return createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Server Components cannot write cookies; route handlers can.
          }
        },
      },
    },
  );
}

/** Bypasses RLS and can read raw PII. For trusted scripts only, never public routes. */
export function createServiceClient() {
  const env = readServiceEnv();
  return createSupabaseClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
