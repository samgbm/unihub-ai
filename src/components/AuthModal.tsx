"use client";

import { LoaderCircle, MailCheck } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { useAction } from "@/hooks/use-action";
import { sendJson } from "@/lib/api-client";
import { UNIVERSITIES, universityOfEmail } from "@/lib/faculties";
import { useAccount } from "./AccountProvider";
import { ErrorText, Field } from "./Field";
import { useLocale } from "./locale-provider";
import { Modal } from "./Modal";

const RESEND_SECONDS = 60;

function SentNotice({ email, onChange }: { email: string; onChange: () => void }) {
  const { auth, errors } = useLocale().t.account;
  const { busy, error, run } = useAction();
  const [wait, setWait] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (wait === 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function resend() {
    if (await run(() => sendJson("/api/auth/sign-in", "POST", { email }))) setWait(RESEND_SECONDS);
  }

  return (
    <div role="status">
      <span className="grid size-12 place-items-center rounded-2xl bg-accent/10 text-accent">
        <MailCheck aria-hidden className="size-6" />
      </span>
      <h2 className="mt-5 text-xl font-semibold tracking-tight">{auth.sentTitle}</h2>
      <p className="mt-2 text-sm leading-relaxed text-pretty break-words text-muted">
        {auth.sentBody(email)}
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={resend}
          disabled={busy || wait > 0}
          className="btn btn-quiet tabular-nums"
        >
          {wait > 0 ? auth.resendIn(wait) : auth.resend}
        </button>
        <button type="button" onClick={onChange} className="btn text-muted hover:text-foreground">
          {auth.change}
        </button>
      </div>
      <ErrorText>{error && errors[error]}</ErrorText>
    </div>
  );
}

function SignInForm({ onSent }: { onSent: (email: string) => void }) {
  const { auth, errors } = useLocale().t.account;
  const { linkFailed } = useAccount();
  const { busy, error, run } = useAction();
  const [email, setEmail] = useState("");
  const university = universityOfEmail(email);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (await run(() => sendJson("/api/auth/sign-in", "POST", { email }))) onSent(email.trim());
  }

  return (
    <form onSubmit={submit} noValidate>
      <h2 className="pr-10 text-xl font-semibold tracking-tight text-balance">{auth.title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-pretty text-muted">{auth.body}</p>
      {linkFailed && !error && <ErrorText>{auth.failed}</ErrorText>}
      <Field label={auth.email} className="mt-5">
        {(id) => (
          <input
            id={id}
            type="email"
            autoFocus
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={error !== null}
            placeholder="ana.torres@uni.pe"
            className="field h-12 text-base sm:text-base"
          />
        )}
      </Field>
      {/* Always one line tall, so recognising the university shifts nothing. */}
      <p aria-live="polite" className="mt-2 h-5 truncate text-sm text-muted">
        {university
          ? auth.at(UNIVERSITIES[university].name)
          : Object.values(UNIVERSITIES).map(({ domain }) => `@${domain}`).join("   ")}
      </p>
      <ErrorText>{error && errors[error]}</ErrorText>
      <button type="submit" disabled={busy || !email.trim()} className="btn btn-primary mt-5 h-12 w-full">
        {busy && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
        {busy ? auth.sending : auth.send}
      </button>
    </form>
  );
}

export function AuthModal() {
  const { auth } = useLocale().t.account;
  const { panel, closePanel } = useAccount();
  const [sentTo, setSentTo] = useState<string>();

  return (
    <Modal open={panel === "auth"} onClose={closePanel} label={auth.title}>
      <div className="p-7">
        {sentTo ? (
          <SentNotice email={sentTo} onChange={() => setSentTo(undefined)} />
        ) : (
          <SignInForm onSent={setSentTo} />
        )}
      </div>
    </Modal>
  );
}
