import { type NextRequest, NextResponse } from "next/server";
import { logger, startTimer } from "@/lib/logger";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const ROUTE = "/auth/callback";

async function finish(
  request: NextRequest,
  signIn: (supabase: Awaited<ReturnType<typeof createClient>>) => Promise<{ error: unknown }>,
) {
  const elapsed = startTimer();
  let error: unknown;
  try {
    ({ error } = await signIn(await createClient()));
  } catch (thrown) {
    error = thrown;
  }
  const context = { route: ROUTE, durationMs: elapsed(), method: request.method };
  if (error) logger.warn("Sign-in link rejected", { ...context, error });
  else logger.info("Signed in", context);
  // 303 so the form post below turns into a plain page load.
  return NextResponse.redirect(new URL(error ? "/?auth=failed" : "/", request.nextUrl.origin), 303);
}

/** Supabase's own email template lands here with a code, or with an error and no code. */
export function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  return finish(request, async (supabase) =>
    code
      ? supabase.auth.exchangeCodeForSession(code)
      : { error: params.get("error_code") ?? "missing code" },
  );
}

/** Our own template goes through /auth/confirm, which posts the token here. */
export async function POST(request: NextRequest) {
  const form = await request.formData().catch(() => new FormData());
  return finish(request, (supabase) =>
    supabase.auth.verifyOtp({ type: "email", token_hash: String(form.get("token_hash") ?? "") }),
  );
}
