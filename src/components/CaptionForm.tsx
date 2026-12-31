"use client";

import { useState } from "react";
import { LIMITS, type PortfolioItem } from "@/lib/account";
import { Field } from "./Field";
import { useLocale } from "./locale-provider";

type CaptionFormProps = {
  item: PortfolioItem;
  disabled: boolean;
  onSave: (title: string) => void;
  onCancel: () => void;
};

/** Not a <form>: it sits inside the profile form, and forms cannot be nested. */
export function CaptionForm({ item, disabled, onSave, onCancel }: CaptionFormProps) {
  const { profile } = useLocale().t.account;
  const [title, setTitle] = useState(item.title);

  return (
    <div className="mt-3 rounded-2xl border border-line p-4">
      <Field label={profile.caption} hint={profile.captionHint}>
        {(id) => (
          <input
            id={id}
            autoFocus
            value={title}
            maxLength={LIMITS.title}
            onChange={(event) => setTitle(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              if (!disabled) onSave(title.trim());
            }}
            className="field h-11"
          />
        )}
      </Field>
      <div className="mt-3 flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="btn btn-quiet h-9 px-4">
          {profile.cancel}
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onSave(title.trim())}
          className="btn btn-primary h-9 px-4"
        >
          {profile.saveCaption}
        </button>
      </div>
    </div>
  );
}
