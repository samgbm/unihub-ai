import { type NextRequest, NextResponse } from "next/server";
import type { z } from "zod";
import { ERROR_CODES, type ErrorCode } from "./account";
import { logger, startTimer } from "./logger";
import { SupabaseConfigError } from "./supabase/env";
import { createClient } from "./supabase/server";

/** An expected failure. The code reaches the browser; `cause` only reaches the logs. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    cause?: unknown,
  ) {
    super(code, { cause });
  }
}

const STATUS: Partial<Record<ErrorCode, number>> = {
  SIGN_IN_REQUIRED: 401,
  NOT_ELIGIBLE: 403,
  PROFILE_REQUIRED: 403,
  NOT_FOUND: 404,
  ALREADY_REQUESTED: 409,
  MEDIA_LIMIT: 409,
  NO_CREDITS: 429,
};

type Result<T> = { data: T; error: null } | { data: null; error: { code: string; message: string } };

/** Returns a database result, or throws the matching ApiError. */
export function unwrap<T>({ data, error }: Result<T>): T {
  if (!error) return data;
  if (error.code === "42501") throw new ApiError(401, "SIGN_IN_REQUIRED");
  const code = ERROR_CODES.find((candidate) => candidate === error.message);
  if (code) throw new ApiError(STATUS[code] ?? 400, code);
  throw new Error(`${error.code}: ${error.message}`);
}

/** Validates input. The rejected values could be personal, so only field names are logged. */
export function parse<T>(schema: z.ZodType<T>, input: unknown, code: ErrorCode): T {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const fields = result.error.issues.map((issue) => issue.path.join(".")).join(", ");
  throw new ApiError(400, code, fields);
}

export const readJson = (request: NextRequest): Promise<unknown> =>
  request.json().catch(() => null);

/** Client for a signed-in caller. The database still decides what they may do. */
export async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) throw new ApiError(401, "SIGN_IN_REQUIRED");
  return supabase;
}

type Reply = { body: object | Response; status?: number; log?: Record<string, unknown> };

/** Wraps a handler with structured logging, error mapping and no-store JSON responses. */
export function apiRoute<Rest extends unknown[]>(
  route: string,
  run: (request: NextRequest, ...rest: Rest) => Promise<Reply>,
) {
  return async (request: NextRequest, ...rest: Rest): Promise<Response> => {
    const elapsed = startTimer();
    const context = () => ({ route, method: request.method, durationMs: elapsed() });
    try {
      const { body, status = 200, log } = await run(request, ...rest);
      logger.info("Request ok", { ...log, ...context(), status });
      if (body instanceof Response) return body;
      return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
    } catch (error) {
      const known = error instanceof ApiError ? error : null;
      const status = known?.status ?? (error instanceof SupabaseConfigError ? 503 : 502);
      const code = known?.code ?? "UNAVAILABLE";
      if (known && status < 500) {
        logger.warn("Request rejected", { ...context(), status, code, detail: known.cause });
      } else {
        logger.error("Request failed", { ...context(), status, code, error: known?.cause ?? error });
      }
      return NextResponse.json(
        { error: code },
        { status, headers: { "Cache-Control": "no-store" } },
      );
    }
  };
}
