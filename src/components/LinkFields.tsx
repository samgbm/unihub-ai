"use client";

import { type Platform, PLATFORMS, type ProfileInput } from "@/lib/account";
import { useLocale } from "./locale-provider";

const sites: Record<Platform, { name: string; prefix: string }> = {
  GITHUB: { name: "GitHub", prefix: "github.com/" },
  LINKEDIN: { name: "LinkedIn", prefix: "linkedin.com/in/" },
  BEHANCE: { name: "Behance", prefix: "behance.net/" },
};

/** Accepts a pasted profile address as well as a bare username. */
export function toHandle(value: string) {
  const path = value.trim().replace(/[?#].*$/, "").replace(/\/+$/, "");
  return encodeURI(decodeURI(path.split("/").at(-1) ?? "")).replace(/^@/, "");
}

type LinkFieldsProps = {
  links: ProfileInput["links"];
  onChange: (links: ProfileInput["links"]) => void;
};

export function LinkFields({ links, onChange }: LinkFieldsProps) {
  const { profile } = useLocale().t.account;

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">{profile.links}</legend>
      <div className="divide-y divide-line rounded-xl border border-line bg-fill/60">
        {PLATFORMS.map((platform) => (
          <label key={platform} className="flex h-11 items-center px-3.5 text-base sm:text-sm">
            <span className="sr-only">{sites[platform].name}</span>
            <span aria-hidden className="shrink-0 text-muted">{sites[platform].prefix}</span>
            <input
              value={links[platform] ?? ""}
              maxLength={200}
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => onChange({ ...links, [platform]: event.target.value })}
              onBlur={(event) => {
                try {
                  onChange({ ...links, [platform]: toHandle(event.target.value) });
                } catch {
                  // A stray % is not a valid address. Saving will point it out.
                }
              }}
              className="h-full min-w-0 flex-1 bg-transparent outline-none"
            />
          </label>
        ))}
      </div>
      <p className="mt-1.5 text-xs text-pretty text-muted">{profile.linksHint}</p>
    </fieldset>
  );
}
