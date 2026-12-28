import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  type DirectoryRecord,
  directoryQuerySchema,
  directoryRecordSchema,
  toSearchTerms,
} from "@/lib/directory";
import { logger, startTimer } from "@/lib/logger";
import { SupabaseConfigError } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const ROUTE = "/api/directory";
// Named explicitly so a column added to the view is never served by accident.
const COLUMNS =
  "person_id, first_name, last_name, faculty_code, faculty_name, academic_status, enrollment_year, bio, skills, open_to_mentor, is_featured, avatar_url, masked_email, masked_phone, is_unmasked, relationships, social_links, locked_media";

export async function GET(request: NextRequest) {
  const elapsed = startTimer();

  const respond = (status: number, data: DirectoryRecord[], error?: string) =>
    NextResponse.json(
      {
        data,
        meta: { count: data.length, masked: true, latencyMs: elapsed() },
        ...(error && { error }),
      },
      { status, headers: { "Cache-Control": "no-store" } },
    );

  const params = directoryQuerySchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams),
  );
  if (!params.success) {
    const fields = params.error.issues.map((issue) => issue.path.join(".")).join(", ");
    logger.warn("Directory query rejected", {
      route: ROUTE,
      durationMs: elapsed(),
      status: 400,
      fields,
    });
    return respond(400, [], `Invalid query parameters: ${fields}`);
  }

  try {
    const { faculty, status, mentor, q } = params.data;
    const supabase = await createClient();

    let query = supabase.from("v_directory_masked").select(COLUMNS);
    if (faculty) query = query.in("faculty_code", faculty);
    if (status) query = query.eq("academic_status", status);
    if (mentor !== undefined) query = query.eq("open_to_mentor", mentor);
    for (const term of toSearchTerms(q)) query = query.ilike("search_text", `%${term}%`);

    const { data, error } = await query
      .order("is_featured", { ascending: false })
      .order("last_name")
      .order("person_id");
    if (error) throw new Error(`${error.code}: ${error.message}`);

    const records = z.array(directoryRecordSchema).safeParse(data);
    if (!records.success) {
      // Log field paths only: the rejected values could be raw PII.
      const paths = records.error.issues.map((issue) => issue.path.join("."));
      throw new Error(`Rows failed the masking contract at ${paths.join(", ")}`);
    }

    // The search text itself is not logged; people search for names.
    logger.info("Directory query ok", {
      route: ROUTE,
      durationMs: elapsed(),
      status: 200,
      count: records.data.length,
      filters: { faculty, status, mentor, hasSearch: Boolean(q) },
    });
    return respond(200, records.data);
  } catch (error) {
    const status = error instanceof SupabaseConfigError ? 503 : 502;
    logger.error("Directory query failed", {
      route: ROUTE,
      durationMs: elapsed(),
      status,
      error,
    });
    return respond(status, [], "The directory is temporarily unavailable.");
  }
}
