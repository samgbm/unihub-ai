import { ApiError, apiRoute } from "@/lib/api";
import { readPublicEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f-]{36}$/;
const RANGE = /^bytes=\d*-\d*$/;

const HEADERS = {
  "Accept-Ranges": "bytes",
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "private, max-age=300",
  Vary: "Cookie",
};

type Context = { params: Promise<{ person: string; media: string }> };

/** Part of a file, still read as the caller. Safari only plays video that is served this way. */
async function readRange(supabase: Awaited<ReturnType<typeof createClient>>, path: string, range: string) {
  const env = readPublicEnv();
  const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const { data } = await supabase.auth.getSession();
  const file = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/media/${path}`, {
    headers: { apikey: key, Authorization: `Bearer ${data.session?.access_token ?? key}`, Range: range },
    cache: "no-store",
  });
  if (!file.ok) throw new ApiError(404, "NOT_FOUND");

  const headers = new Headers(HEADERS);
  for (const name of ["Content-Type", "Content-Length", "Content-Range"]) {
    const value = file.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(file.body, { status: file.status, headers });
}

/**
 * Streams a file as the caller, so the storage rules decide on every request. There is no
 * signed link that someone could pass on. A refusal looks the same as a missing file.
 */
export const GET = apiRoute("/api/media", async (request, { params }: Context) => {
  const { person, media } = await params;
  if (!UUID.test(person) || !UUID.test(media)) throw new ApiError(404, "NOT_FOUND");

  const supabase = await createClient();
  const path = `${person}/${media}`;
  const range = request.headers.get("range");
  if (range && RANGE.test(range)) {
    const body = await readRange(supabase, path, range);
    return { body, status: body.status, log: { range } };
  }

  const { data, error } = await supabase.storage.from("media").download(path);
  if (error) throw new ApiError(404, "NOT_FOUND");
  const body = new Response(data, { headers: { ...HEADERS, "Content-Type": data.type } });
  return { body, log: { bytes: data.size } };
});
