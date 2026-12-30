"use client";

import { useLocale } from "./locale-provider";

export function ConfirmSignIn({ tokenHash }: { tokenHash: string }) {
  const { auth } = useLocale().t.account;

  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <form
        action="/auth/callback"
        method="post"
        className="w-full max-w-[420px] rounded-3xl border border-line bg-fill/60 p-7"
      >
        <input type="hidden" name="token_hash" value={tokenHash} />
        <h1 className="text-xl font-semibold tracking-tight">{auth.confirmTitle}</h1>
        <p className="mt-2 text-sm text-muted">{auth.confirmBody}</p>
        <button type="submit" className="btn btn-primary mt-6 h-12 w-full">{auth.confirm}</button>
      </form>
    </main>
  );
}
