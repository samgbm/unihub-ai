import { createServerClient } from "@supabase/ssr";
// Also makes importing this module from a Client Component a build error.
import { cookies } from "next/headers";
import type { Database } from "./database.types";
import { readPublicEnv } from "./env";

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
      cookieOptions: {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
      },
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
