import { type NextRequest, NextResponse } from "next/server";
import { CLAUDE_MODEL, planWithClaude } from "@/lib/ai/claudePlan";
import { fallbackPlan } from "@/lib/ai/fallbackPlan";
import { matchReason } from "@/lib/ai/matchReason";
import { FALLBACK_MODEL } from "@/lib/ai/plan";
import { type AskAnswer, askRequestSchema } from "@/lib/ai/querySchema";
import { loadSkills, matchSkillSpelling, runPlan } from "@/lib/ai/runPlan";
import { type Locale, LOCALE_COOKIE, resolveLocale } from "@/lib/i18n";
import { logger, startTimer } from "@/lib/logger";
import { SupabaseConfigError } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const ROUTE = "/api/ai-search";

/** Claude first. A missing key, timeout, rate limit or malformed reply uses keywords instead. */
async function makePlan(query: string, skills: string[], locale: Locale) {
  const elapsed = startTimer();
  try {
    const { plan, ...tokens } = await planWithClaude(query, skills, locale);
    return { plan, model: CLAUDE_MODEL, usage: { planMs: elapsed(), ...tokens } };
  } catch (error) {
    logger.warn("Claude plan failed, using keywords", {
      route: ROUTE,
      durationMs: elapsed(),
      error,
    });
    const plan = fallbackPlan(query, skills, locale);
    return { plan, model: FALLBACK_MODEL, usage: { planMs: elapsed() } };
  }
}

export async function POST(request: NextRequest) {
  const elapsed = startTimer();

  const respond = (status: number, body: Omit<AskAnswer, "latencyMs"> | { error: string }) =>
    NextResponse.json(
      { ...body, latencyMs: elapsed() },
      { status, headers: { "Cache-Control": "no-store" } },
    );

  const body = askRequestSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    logger.warn("AI search rejected", { route: ROUTE, durationMs: elapsed(), status: 400 });
    return respond(400, { error: "Send { query } with 1 to 200 characters." });
  }

  try {
    const { query } = body.data;
    const locale = resolveLocale(
      request.cookies.get(LOCALE_COOKIE)?.value,
      request.headers.get("accept-language"),
    );
    const supabase = await createClient();
    const skills = await loadSkills(supabase);

    const { plan: draft, model, usage } = await makePlan(query, skills, locale);
    const plan = matchSkillSpelling(draft, skills);
    const people = await runPlan(supabase, plan);
    const results = people.map((person) => ({
      ...person,
      matchReason: matchReason(person, plan, locale),
    }));

    // The question itself is not logged; people search for names.
    logger.info("AI search ok", {
      route: ROUTE,
      durationMs: elapsed(),
      status: 200,
      model,
      count: results.length,
      ...usage,
    });
    return respond(200, { plan, results, model, planMs: usage.planMs });
  } catch (error) {
    const status = error instanceof SupabaseConfigError ? 503 : 502;
    logger.error("AI search failed", { route: ROUTE, durationMs: elapsed(), status, error });
    return respond(status, { error: "Search is temporarily unavailable." });
  }
}
