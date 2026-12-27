import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";
import { readPublicEnv } from "./env";

/** Browser client. Can read v_directory_masked only; the database denies the rest. */
export function createClient() {
  const env = readPublicEnv();
  return createBrowserClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}
