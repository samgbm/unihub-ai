import { type Account, MAX_UPLOAD_BYTES } from "@/lib/account";
import { mediaFormSchema } from "@/lib/account-schema";
import { ApiError, apiRoute, parse, requireUser, unwrap } from "@/lib/api";
import { sniffImage } from "@/lib/sniff-image";

export const dynamic = "force-dynamic";

const ROUTE = "/api/me/media";

async function requirePerson() {
  const supabase = await requireUser();
  const account = unwrap(await supabase.rpc("my_account")) as Account | null;
  if (!account?.person) throw new ApiError(403, "PROFILE_REQUIRED");
  return { supabase, personId: account.person.person_id };
}

export const POST = apiRoute(ROUTE, async (request) => {
  const form = await request.formData().catch(() => new FormData());
  const { file, type, title } = parse(mediaFormSchema, Object.fromEntries(form), "INVALID_MEDIA");
  if (file.size > MAX_UPLOAD_BYTES) throw new ApiError(400, "INVALID_MEDIA", "too large");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const contentType = sniffImage(bytes);
  if (!contentType) throw new ApiError(400, "INVALID_MEDIA", "not an image");

  const { supabase, personId } = await requirePerson();
  const bucket = supabase.storage.from("media");
  const mediaId = crypto.randomUUID();
  const path = `${personId}/${mediaId}`;

  const upload = await bucket.upload(path, bytes, { contentType });
  if (upload.error) throw upload.error;

  let replaced: string[];
  try {
    replaced = unwrap(
      await supabase.rpc("add_media", { p_media_id: mediaId, p_type: type, p_title: title }),
    );
  } catch (error) {
    await bucket.remove([path]);
    throw error;
  }
  if (replaced.length > 0) await bucket.remove(replaced.map((id) => `${personId}/${id}`));

  return { status: 201, body: { media_id: mediaId }, log: { type, bytes: bytes.length } };
});

export const DELETE = apiRoute(ROUTE, async (request) => {
  const id = request.nextUrl.searchParams.get("id") ?? "";
  if (!/^[0-9a-f-]{36}$/.test(id)) throw new ApiError(400, "INVALID_MEDIA");
  const { supabase, personId } = await requirePerson();
  // The row goes first: without it nobody else can open the file.
  unwrap(await supabase.rpc("remove_media", { p_media_id: id }));
  const { error } = await supabase.storage.from("media").remove([`${personId}/${id}`]);
  if (error) throw error;
  return { body: { deleted: true } };
});
