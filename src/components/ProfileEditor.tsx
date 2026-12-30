"use client";

import { Check, LoaderCircle } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useAction } from "@/hooks/use-action";
import type { Account, ProfileInput } from "@/lib/account";
import { fetchJson, sendJson } from "@/lib/api-client";
import { useAccount } from "./AccountProvider";
import { DeleteAccount } from "./DeleteAccount";
import { ErrorText } from "./Field";
import { useLocale } from "./locale-provider";
import { PhotoField } from "./PhotoField";
import { PortfolioEditor } from "./PortfolioEditor";
import { ProfileFields } from "./ProfileFields";
import { SlideOver } from "./SlideOver";

const emptyProfile: ProfileInput = {
  first_name: "",
  last_name: "",
  phone_number: null,
  is_public: false,
  faculty_code: "",
  academic_status: "ACTIVE",
  enrollment_year: new Date().getFullYear(),
  bio: "",
  skills: [],
  open_to_mentor: false,
  links: {},
};

function Editor({ account }: { account: Account }) {
  const { profile: t, errors, signOut } = useLocale().t.account;
  const { reload } = useAccount();
  const { busy, error, run } = useAction();
  const { person } = account;
  const [draft, setDraft] = useState<ProfileInput>(person ?? emptyProfile);
  const [saved, setSaved] = useState(false);

  function change(changes: Partial<ProfileInput>) {
    setSaved(false);
    setDraft((current) => ({ ...current, ...changes }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const ok = await run(async () => {
      await sendJson("/api/me", "PUT", draft);
      await reload();
    });
    setSaved(ok);
  }

  async function leave() {
    const ok = await run(() => fetchJson("/api/auth/sign-out", { method: "POST" }));
    if (ok) window.location.reload();
  }

  return (
    <form onSubmit={submit} className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto overscroll-contain px-6 pt-5 pb-10">
        <h2 className="pr-10 text-2xl font-semibold tracking-tight">
          {person ? t.editTitle : t.createTitle}
        </h2>
        <p className="mt-1 truncate text-sm text-muted">{account.email}</p>
        <p className="mt-4 text-sm leading-relaxed text-pretty">{t.intro}</p>
        {person && <PhotoField person={person} />}
        <ProfileFields draft={draft} university={account.university_code} onChange={change} />
        {person && <PortfolioEditor items={person.portfolio} />}
        <div className="mt-10 border-t border-line pt-6">
          <button type="button" onClick={leave} disabled={busy} className="btn btn-quiet">
            {signOut}
          </button>
          <DeleteAccount />
        </div>
      </div>
      <div className="border-t border-line px-6 py-4">
        <ErrorText>{error && errors[error]}</ErrorText>
        <button type="submit" disabled={busy} className="btn btn-primary h-11 w-full not-first:mt-3">
          {busy && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
          {saved && !busy && <Check aria-hidden className="size-4" />}
          <span role="status">{busy ? t.saving : saved ? t.saved : person ? t.save : t.create}</span>
        </button>
      </div>
    </form>
  );
}

function WrongUniversity({ email }: { email: string }) {
  const { errors, signOut } = useLocale().t.account;
  return (
    <div className="px-6 pt-16">
      <p className="text-sm break-words text-muted">{email}</p>
      <p className="mt-2 text-base font-medium text-pretty">{errors.NOT_ELIGIBLE}</p>
      <button
        type="button"
        onClick={() =>
          void fetchJson("/api/auth/sign-out", { method: "POST" }).then(() => window.location.reload())
        }
        className="btn btn-quiet mt-5"
      >
        {signOut}
      </button>
    </div>
  );
}

/** Creates or edits the signed-in person's own profile. */
export function ProfileEditor() {
  const { profile: t } = useLocale().t.account;
  const { account, panel, closePanel } = useAccount();

  return (
    <SlideOver
      open={panel === "profile" && account !== null}
      onClose={closePanel}
      side="right"
      label={account?.person ? t.editTitle : t.createTitle}
      className="max-w-[520px]"
    >
      {(account?.university_code || account?.is_admin) && <Editor account={account} />}
      {account && !account.university_code && !account.is_admin && <WrongUniversity email={account.email} />}
    </SlideOver>
  );
}
