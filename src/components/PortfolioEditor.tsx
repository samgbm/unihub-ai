"use client";

import { ImagePlus, LoaderCircle, X } from "lucide-react";
import { useState } from "react";
import { useAction } from "@/hooks/use-action";
import { CLIP_TYPES, LIMITS, type PortfolioItem } from "@/lib/account";
import { fetchJson, sendJson } from "@/lib/api-client";
import { uploadPost } from "@/lib/clip";
import { useAccount } from "./AccountProvider";
import { CaptionForm } from "./CaptionForm";
import { ErrorText } from "./Field";
import { FilePicker } from "./FilePicker";
import { useLocale } from "./locale-provider";
import { MediaTile } from "./MediaTile";

const ACCEPT = ["image/*", ...CLIP_TYPES].join(",");

export function PortfolioEditor({ items }: { items: PortfolioItem[] }) {
  const { profile, errors } = useLocale().t.account;
  const { reload } = useAccount();
  const { busy, error, run } = useAction();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const editing = items.find((item) => item.media_id === editingId);

  const add = (files: File[]) =>
    void run(async () => {
      setUploading(true);
      try {
        // One at a time, so the order they were picked in is the order they show in.
        for (const file of files) await uploadPost(file);
      } finally {
        setUploading(false);
        await reload();
      }
    });
  const remove = (id: string) =>
    void run(async () => {
      await fetchJson(`/api/me/media?id=${id}`, { method: "DELETE" });
      await reload();
    });
  const saveCaption = (id: string, title: string) =>
    void run(async () => {
      await sendJson("/api/me/media", "PATCH", { id, title });
      await reload();
      setEditingId(null);
    });

  return (
    <section aria-label={profile.portfolio} className="mt-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-medium">{profile.portfolio}</h3>
          <p className="mt-0.5 text-xs text-pretty text-muted">{profile.portfolioHint}</p>
        </div>
        <FilePicker multiple accept={ACCEPT} disabled={busy || items.length >= LIMITS.portfolio} onPick={add}>
          {uploading ? (
            <LoaderCircle aria-hidden className="size-4 animate-spin" />
          ) : (
            <ImagePlus aria-hidden className="size-4" />
          )}
          <span role="status">{uploading ? profile.uploading : profile.addImages}</span>
        </FilePicker>
      </div>
      <ErrorText>{error && errors[error]}</ErrorText>
      {items.length > 0 && (
        <ul className="mt-3 grid grid-cols-3 gap-1 overflow-hidden rounded-xl">
          {items.map((item) => (
            <li key={item.media_id} className="relative aspect-square overflow-hidden bg-fill">
              <MediaTile item={item} />
              <button
                type="button"
                onClick={() => setEditingId(item.media_id)}
                aria-label={`${profile.editCaption} ${item.title}`.trim()}
                className="absolute inset-0 flex items-end bg-linear-to-t from-black/60 to-transparent to-50% p-2 text-left text-xs font-medium text-white focus-visible:-outline-offset-2"
              >
                <span className="truncate">{item.title || profile.editCaption}</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => remove(item.media_id)}
                aria-label={`${profile.removeImage} ${item.title}`.trim()}
                className="absolute top-1.5 left-1.5 grid size-8 place-items-center rounded-full bg-black/60 text-white backdrop-blur-md transition-colors duration-200 hover:bg-black/80"
              >
                <X aria-hidden className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <CaptionForm
          key={editing.media_id}
          item={editing}
          disabled={busy}
          onSave={(title) => saveCaption(editing.media_id, title)}
          onCancel={() => setEditingId(null)}
        />
      )}
    </section>
  );
}
