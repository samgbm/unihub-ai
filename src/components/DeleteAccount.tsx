"use client";

import { useState } from "react";
import { useAction } from "@/hooks/use-action";
import { fetchJson } from "@/lib/api-client";
import { ErrorText } from "./Field";
import { useLocale } from "./locale-provider";

/** Asks once more in place, because this cannot be undone. */
export function DeleteAccount() {
  const { profile, errors } = useLocale().t.account;
  const { busy, error, run } = useAction();
  const [asking, setAsking] = useState(false);

  async function remove() {
    if (await run(() => fetchJson("/api/me", { method: "DELETE" }, 30_000))) window.location.reload();
  }

  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className="btn text-offline hover:bg-offline/10">
        {profile.delete}
      </button>
    );
  }
  return (
    <div className="mt-4 rounded-2xl border border-offline/40 p-4">
      <p className="text-sm text-pretty">{profile.deleteBody}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={remove} className="btn h-9 bg-offline px-4 text-white">
          {profile.deleteConfirm}
        </button>
        <button type="button" disabled={busy} onClick={() => setAsking(false)} className="btn btn-quiet h-9 px-4">
          {profile.cancel}
        </button>
      </div>
      <ErrorText>{error && errors[error]}</ErrorText>
    </div>
  );
}
