import { apiRoute } from "@/lib/api";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const POST = apiRoute("/api/auth/sign-out", async () => {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  return { body: { signedOut: true } };
});
