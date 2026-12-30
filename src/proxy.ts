import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { readPublicEnv } from "@/lib/supabase/env";

/** Keeps sessions fresh: pages cannot write cookies, so an expired token is renewed here. */
export async function proxy(request: NextRequest) {
  // Supabase falls back to the site root when a redirect address is not on its allow list.
  if (request.nextUrl.pathname === "/" && request.nextUrl.searchParams.has("code")) {
    return NextResponse.redirect(new URL(`/auth/callback${request.nextUrl.search}`, request.url));
  }

  let response = NextResponse.next({ request });
  const hasSession = request.cookies.getAll().some(({ name }) => name.startsWith("sb-"));
  if (!hasSession) return response;

  try {
    const env = readPublicEnv();
    const supabase = createServerClient(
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
          getAll: () => request.cookies.getAll(),
          setAll(cookies) {
            for (const { name, value } of cookies) request.cookies.set(name, value);
            response = NextResponse.next({ request });
            for (const { name, value, options } of cookies) {
              response.cookies.set(name, value, options);
            }
          },
        },
      },
    );
    await supabase.auth.getClaims();
  } catch {
    // Without a session the page still works for visitors. readPublicEnv logs bad config.
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/health|auth/callback).*)"],
};
