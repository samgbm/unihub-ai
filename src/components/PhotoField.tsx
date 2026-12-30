"use client";

import { LoaderCircle } from "lucide-react";
import { useAction } from "@/hooks/use-action";
import type { MyProfile } from "@/lib/account";
import { fetchJson } from "@/lib/api-client";
import { uploadImage } from "@/lib/image";
import { useAccount } from "./AccountProvider";
import { Avatar } from "./Avatar";
import { ErrorText } from "./Field";
import { FilePicker } from "./FilePicker";
import { useLocale } from "./locale-provider";

export function PhotoField({ person }: { person: MyProfile }) {
  const { profile, errors } = useLocale().t.account;
  const { reload } = useAccount();
  const { busy, error, run } = useAction();

  const change = (action: () => Promise<unknown>) =>
    void run(async () => {
      await action();
      await reload();
    });

  return (
    <section aria-label={profile.photo} className="mt-6">
      <div className="flex items-center gap-5">
        <span className="relative">
          <Avatar person={person} size={88} className="size-22 text-2xl" />
          {busy && (
            <span className="absolute inset-0 grid place-items-center rounded-full bg-background/70">
              <LoaderCircle aria-hidden className="size-5 animate-spin" />
            </span>
          )}
        </span>
        <div>
          <div className="flex flex-wrap gap-2">
            <FilePicker disabled={busy} onPick={([file]) => file && change(() => uploadImage(file, "PHOTO"))}>
              {profile.changePhoto}
            </FilePicker>
            {person.avatar_url && (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  change(() =>
                    fetchJson(`/api/me/media?id=${person.avatar_url!.split("/").at(-1)}`, { method: "DELETE" }),
                  )
                }
                className="btn h-9 px-3 text-muted hover:text-foreground"
              >
                {profile.removePhoto}
              </button>
            )}
          </div>
          <p className="mt-2 text-xs text-pretty text-muted">{profile.photoHint}</p>
        </div>
      </div>
      <ErrorText>{error && errors[error]}</ErrorText>
    </section>
  );
}
