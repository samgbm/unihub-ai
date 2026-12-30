import { z } from "zod";
import { ApiError, apiRoute, parse, readJson } from "@/lib/api";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const schema = z.object({ email: z.string().trim().toLowerCase().max(254).pipe(z.email()) });

/** Emails a one-time sign-in link. No password is ever asked for or stored. */
export const POST = apiRoute("/api/auth/sign-in", async (request) => {
  const { email } = parse(schema, await readJson(request), "INVALID_EMAIL");
  const supabase = await createClient();
  const { data: allowed, error: allowError } = await supabase.rpc("can_sign_in", { p_email: email });
  if (allowError) throw allowError;
  if (!allowed) throw new ApiError(403, "NOT_ELIGIBLE");
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${request.nextUrl.origin}/auth/callback` },
  });
  if (error) {
    if (error.status === 429) throw new ApiError(429, "EMAIL_RATE_LIMIT", error);
    // Includes email_address_not_authorized, which means no email provider is set up yet.
    throw new ApiError(503, "EMAIL_UNAVAILABLE", error);
  }
  return { body: { sent: true } };
});
