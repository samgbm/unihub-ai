import type { Account } from "./account";
import { ApiError, requireUser, unwrap } from "./api";

/** Client for a signed-in caller who has a profile, with that profile's id. */
export async function requirePerson() {
  const supabase = await requireUser();
  const account = unwrap(await supabase.rpc("my_account")) as Account | null;
  if (!account?.person) throw new ApiError(403, "PROFILE_REQUIRED");
  return { supabase, personId: account.person.person_id };
}
