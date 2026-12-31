import { clipFinishSchema, clipStartSchema } from "@/lib/account-schema";
import { apiRoute, parse, readJson, unwrap } from "@/lib/api";
import { requirePerson } from "@/lib/require-person";

export const dynamic = "force-dynamic";

const ROUTE = "/api/me/media/clip";

/**
 * Hands out a one-time upload address in the caller's own folder. Clips are too big to pass
 * through a serverless function, so the browser sends them straight to private storage.
 */
export const POST = apiRoute(ROUTE, async (request) => {
  const { type, size } = parse(clipStartSchema, await readJson(request), "INVALID_MEDIA");
  const { supabase, personId } = await requirePerson();
  const mediaId = crypto.randomUUID();
  const { data, error } = await supabase.storage
    .from("media")
    .createSignedUploadUrl(`${personId}/${mediaId}`);
  if (error) throw error;
  return { status: 201, body: { media_id: mediaId, upload_url: data.signedUrl }, log: { type, bytes: size } };
});

/** Adds an uploaded clip to the caller's portfolio. Until then nobody else can open it. */
export const PUT = apiRoute(ROUTE, async (request) => {
  const { id, title } = parse(clipFinishSchema, await readJson(request), "INVALID_MEDIA");
  const { supabase, personId } = await requirePerson();
  try {
    unwrap(await supabase.rpc("add_media", { p_media_id: id, p_type: "PORTFOLIO", p_title: title }));
  } catch (error) {
    // Only an unattached file is removed: repeating this call must not delete a saved clip.
    const account = await supabase.rpc("my_account");
    if (!account.error && !JSON.stringify(account.data).includes(id)) {
      await supabase.storage.from("media").remove([`${personId}/${id}`]);
    }
    throw error;
  }
  return { body: { media_id: id } };
});
