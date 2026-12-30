import { type Account, type Connection, type MeResponse } from "@/lib/account";
import { profileInputSchema } from "@/lib/account-schema";
import { apiRoute, parse, readJson, requireUser, unwrap } from "@/lib/api";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const ROUTE = "/api/me";

/** The caller's own account and requests. Visitors get `account: null`, not an error. */
export const GET = apiRoute(ROUTE, async () => {
  const supabase = await createClient();
  const { data: session } = await supabase.auth.getClaims();
  const visitor: MeResponse = { account: null, connections: [] };
  if (!session) return { body: visitor, log: { signedIn: false } };

  const [account, connections] = await Promise.all([
    supabase.rpc("my_account").then(unwrap),
    supabase.rpc("my_connections").then(unwrap),
  ]);
  const body: MeResponse = {
    // Null when the account was deleted while this browser still held a session.
    account: account as Account | null,
    connections: connections as Connection[],
  };
  return { body, log: { signedIn: true, connections: body.connections.length } };
});

export const PUT = apiRoute(ROUTE, async (request) => {
  const profile = parse(profileInputSchema, await readJson(request), "INVALID_PROFILE");
  const supabase = await requireUser();
  unwrap(
    await supabase.rpc("save_profile", {
      p_first_name: profile.first_name,
      p_last_name: profile.last_name,
      p_phone: profile.phone_number ?? "",
      p_is_public: profile.is_public,
      p_faculty_code: profile.faculty_code,
      p_academic_status: profile.academic_status,
      p_enrollment_year: profile.enrollment_year,
      p_bio: profile.bio,
      p_skills: [...new Set(profile.skills)],
      p_open_to_mentor: profile.open_to_mentor,
      p_links: profile.links,
    }),
  );
  return { body: { saved: true } };
});

/** Deletes the files first, while the storage rules still recognise their owner. */
export const DELETE = apiRoute(ROUTE, async () => {
  const supabase = await requireUser();
  const account = unwrap(await supabase.rpc("my_account")) as Account | null;
  if (account?.person) {
    const folder = account.person.person_id;
    const media = supabase.storage.from("media");
    const { data: files, error } = await media.list(folder);
    if (error) throw error;
    if (files.length > 0) {
      const removed = await media.remove(files.map((file) => `${folder}/${file.name}`));
      if (removed.error) throw removed.error;
    }
  }
  unwrap(await supabase.rpc("delete_account"));
  await supabase.auth.signOut({ scope: "local" });
  return { body: { deleted: true } };
});
