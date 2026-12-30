"use client";

import { ImagePlus, LoaderCircle, X } from "lucide-react";
import Image from "next/image";
import { useAction } from "@/hooks/use-action";
import { LIMITS, type PortfolioItem } from "@/lib/account";
import { fetchJson } from "@/lib/api-client";
import { uploadImage } from "@/lib/image";
import { useAccount } from "./AccountProvider";
import { ErrorText } from "./Field";
import { FilePicker } from "./FilePicker";
import { useLocale } from "./locale-provider";

export function PortfolioEditor({ items }: { items: PortfolioItem[] }) {
  const { profile, errors } = useLocale().t.account;
  const { reload } = useAccount();
  const { busy, error, run } = useAction();

  const add = (files: File[]) =>
    void run(async () => {
      try {
        // One at a time, so the order they were picked in is the order they show in.
        for (const file of files) await uploadImage(file, "PORTFOLIO");
      } finally {
        await reload();
      }
    });
  const remove = (id: string) =>
    void run(async () => {
      await fetchJson(`/api/me/media?id=${id}`, { method: "DELETE" });
      await reload();
    });

  return (
    <section aria-label={profile.portfolio} className="mt-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-medium">{profile.portfolio}</h3>
          <p className="mt-0.5 text-xs text-pretty text-muted">{profile.portfolioHint}</p>
        </div>
        <FilePicker multiple disabled={busy || items.length >= LIMITS.portfolio} onPick={add}>
          {busy ? (
            <LoaderCircle aria-hidden className="size-4 animate-spin" />
          ) : (
            <ImagePlus aria-hidden className="size-4" />
          )}
          <span role="status">{busy ? profile.uploading : profile.addImages}</span>
        </FilePicker>
      </div>
      <ErrorText>{error && errors[error]}</ErrorText>
      {items.length > 0 && (
        <ul className="mt-3 grid grid-cols-3 gap-2">
          {items.map((item) => (
            <li key={item.media_id} className="relative aspect-square overflow-hidden rounded-xl border border-line bg-fill">
              <Image src={item.url} alt={item.title} fill unoptimized className="object-cover" />
              <button
                type="button"
                disabled={busy}
                onClick={() => remove(item.media_id)}
                aria-label={`${profile.removeImage} ${item.title}`.trim()}
                className="absolute top-1.5 right-1.5 grid size-8 place-items-center rounded-full bg-black/60 text-white backdrop-blur-md transition-colors duration-200 hover:bg-black/80"
              >
                <X aria-hidden className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
