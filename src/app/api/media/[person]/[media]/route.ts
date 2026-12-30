import { ApiError, apiRoute } from "@/lib/api";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f-]{36}$/;

type Context = { params: Promise<{ person: string; media: string }> };

/**
 * Streams a photo as the caller, so the storage rules decide on every request. There is no
 * signed link that someone could pass on. A refusal looks the same as a missing file.
 */
export const GET = apiRoute("/api/media", async (_request, { params }: Context) => {
  const { person, media } = await params;
  if (!UUID.test(person) || !UUID.test(media)) throw new ApiError(404, "NOT_FOUND");

  const supabase = await createClient();
  const { data, error } = await supabase.storage.from("media").download(`${person}/${media}`);
  if (error) throw new ApiError(404, "NOT_FOUND");

  const body = new Response(data, {
    headers: {
      "Content-Type": data.type,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=300",
      Vary: "Cookie",
    },
  });
  return { body, log: { bytes: data.size } };
});
