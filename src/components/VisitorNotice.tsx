"use client";

import { useAccount } from "./AccountProvider";
import { useLocale } from "./locale-provider";

/** Tells visitors why the list is short, and invites the first people into an empty one. */
export function VisitorNotice({ empty }: { empty: boolean }) {
  const { visitor, signIn, profile } = useLocale().t.account;
  const { ready, account, openPanel } = useAccount();
  if (!ready || (account && !empty)) return null;

  const title = !empty ? visitor.title : account ? visitor.memberTitle : visitor.emptyTitle;
  const body = !empty ? visitor.body : account ? visitor.memberBody : visitor.emptyBody;

  return (
    <section
      className={
        empty
          ? "grid min-h-72 place-items-center content-center gap-6 rounded-3xl border border-line bg-fill/60 p-8 text-center"
          : "mb-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-2xl border border-line bg-fill/60 px-5 py-4"
      }
    >
      <div>
        <h3 className={empty ? "text-xl font-semibold tracking-tight" : "text-sm font-semibold"}>{title}</h3>
        <p className="mt-1 max-w-[60ch] text-sm text-pretty text-muted">{body}</p>
      </div>
      <button
        type="button"
        onClick={() => openPanel(account ? "profile" : "auth")}
        className="btn btn-primary"
      >
        {account ? profile.create : signIn}
      </button>
    </section>
  );
}
