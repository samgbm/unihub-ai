import { type NextRequest, NextResponse } from "next/server";
import {
  DIRECTORY_COLUMNS,
  type DirectoryRecord,
  directoryQuerySchema,
  parseDirectoryRows,
  toSearchTerms,
} from "@/lib/directory";
import { logger, startTimer } from "@/lib/logger";
import { SupabaseConfigError } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const ROUTE = "/api/directory";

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
    const { faculty, university, status, mentor, q } = params.data;
    const supabase = await createClient();

    let query = supabase.from("v_directory_masked").select(DIRECTORY_COLUMNS);
    if (faculty) query = query.in("faculty_code", faculty);
    if (university) query = query.eq("university_code", university);
    if (status) query = query.eq("academic_status", status);
    if (mentor !== undefined) query = query.eq("open_to_mentor", mentor);
    for (const term of toSearchTerms(q)) query = query.ilike("search_text", `%${term}%`);

    const { data, error } = await query
      .order("is_featured", { ascending: false })
      .order("last_name")
      .order("person_id");
    if (error) throw new Error(`${error.code}: ${error.message}`);

    const records = parseDirectoryRows(data);

    // The search text itself is not logged; people search for names.
    logger.info("Directory query ok", {
      route: ROUTE,
      durationMs: elapsed(),
      status: 200,
      count: records.length,
      filters: { faculty, university, status, mentor, hasSearch: Boolean(q) },
    });
    return respond(200, records);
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
