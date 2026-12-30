"use client";

import { LoaderCircle } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useAction } from "@/hooks/use-action";
import { LIMITS, type Purpose, PURPOSES } from "@/lib/account";
import { sendJson } from "@/lib/api-client";
import type { DirectoryRecord } from "@/lib/directory";
import { useAccount } from "./AccountProvider";
import { ErrorText, Field } from "./Field";
import { useLocale } from "./locale-provider";

type RequestComposerProps = { person: DirectoryRecord; creditsLeft: number };

/** Asks one person to share contact details, saying why. */
export function RequestComposer({ person, creditsLeft }: RequestComposerProps) {
  const { request, credits, errors } = useLocale().t.account;
  const { reload } = useAccount();
  const { busy, error, run } = useAction();
  const [purpose, setPurpose] = useState<Purpose>(person.open_to_mentor ? "MENTOR" : "TEAMMATE");
  const [message, setMessage] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      await sendJson("/api/unmask", "POST", { targetId: person.person_id, purpose, message });
      await reload();
    });
  };

  return (
    <form onSubmit={submit}>
      <h4 className="text-base font-semibold tracking-tight">{request.title(person.first_name)}</h4>
      <p className="mt-1 text-sm leading-relaxed text-pretty text-muted">{request.body}</p>
      <div role="group" aria-label={request.purpose} className="mt-4 flex rounded-full bg-fill p-0.5">
        {PURPOSES.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === purpose}
            onClick={() => setPurpose(option)}
            className="h-9 flex-1 rounded-full text-xs font-medium text-muted transition-colors duration-200 hover:text-foreground aria-pressed:bg-raised aria-pressed:text-foreground aria-pressed:shadow-sm"
          >
            {request.purposes[option]}
          </button>
        ))}
      </div>
      <Field label={request.message} className="mt-4">
        {(id) => (
          <textarea
            id={id}
            rows={3}
            maxLength={LIMITS.message}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder={request.placeholder}
            className="field resize-none py-2.5 leading-relaxed"
          />
        )}
      </Field>
      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-xs text-pretty text-muted tabular-nums">{credits(creditsLeft)}</p>
        <button type="submit" disabled={busy || creditsLeft === 0} className="btn btn-primary">
          {busy && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
          {request.send}
        </button>
      </div>
      <ErrorText>{creditsLeft === 0 ? errors.NO_CREDITS : error && errors[error]}</ErrorText>
    </form>
  );
}
