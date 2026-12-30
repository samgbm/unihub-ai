import type { Connection, UnmaskedContact, UnmaskResponse } from "@/lib/account";
import { unmaskAnswerSchema, unmaskRequestSchema } from "@/lib/account-schema";
import { ApiError, apiRoute, parse, readJson, requireUser, unwrap } from "@/lib/api";

export const dynamic = "force-dynamic";

const ROUTE = "/api/unmask";

/** Contact details of `?person=`. Only a pair with an approved request gets an answer. */
export const GET = apiRoute(ROUTE, async (request) => {
  const id = request.nextUrl.searchParams.get("person") ?? "";
  if (!/^[0-9a-f-]{36}$/.test(id)) throw new ApiError(400, "INVALID_REQUEST");
  const supabase = await requireUser();
  const unmasked = unwrap(await supabase.rpc("unmasked_contact", { p_person: id }));
  if (!unmasked) throw new ApiError(404, "NOT_FOUND");
  return { body: { status: "APPROVED", unmasked: unmasked as UnmaskedContact } };
});

/** Asks someone to share contact details. Spends one of the day's credits. */
export const POST = apiRoute(ROUTE, async (request) => {
  const input = parse(unmaskRequestSchema, await readJson(request), "INVALID_REQUEST");
  const supabase = await requireUser();
  const created = unwrap(
    await supabase.rpc("request_unmask", {
      p_target: input.targetId,
      p_purpose: input.purpose,
      p_message: input.message,
    }),
  ) as { request_id: string; status: Connection["status"]; credits_left: number };
  return { status: 201, body: { ...created, unmasked: null }, log: { purpose: input.purpose } };
});

/** The person who was asked answers. Approving returns the other side's contact details. */
export const PATCH = apiRoute(ROUTE, async (request) => {
  const input = parse(unmaskAnswerSchema, await readJson(request), "INVALID_REQUEST");
  const supabase = await requireUser();
  const answer = unwrap(
    await supabase.rpc("respond_unmask", {
      p_request: input.requestId,
      p_approve: input.action === "APPROVE",
    }),
  ) as UnmaskResponse;
  return { body: answer, log: { result: answer.status } };
});

/** The person who asked withdraws, or stops sharing. The credit is not refunded. */
export const DELETE = apiRoute(ROUTE, async (request) => {
  const id = request.nextUrl.searchParams.get("id") ?? "";
  if (!/^[0-9a-f-]{36}$/.test(id)) throw new ApiError(400, "INVALID_REQUEST");
  const supabase = await requireUser();
  unwrap(await supabase.rpc("withdraw_unmask", { p_request: id }));
  return { body: { withdrawn: true } };
});
