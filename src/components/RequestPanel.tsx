"use client";

import type { ReactNode } from "react";
import type { Connection } from "@/lib/account";
import type { DirectoryRecord } from "@/lib/directory";
import { useAccount } from "./AccountProvider";
import { ConnectionActions } from "./ConnectionActions";
import { useLocale } from "./locale-provider";
import { RequestComposer } from "./RequestComposer";

function Prompt({ text, action, onAction }: { text: ReactNode; action: string; onAction: () => void }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <p className="text-sm text-pretty">{text}</p>
      <button type="button" onClick={onAction} className="btn btn-primary">
        {action}
      </button>
    </div>
  );
}

function headline(connection: Connection, t: ReturnType<typeof useLocale>["t"]["account"]["request"]) {
  const name = connection.peer.first_name;
  const incoming = connection.direction === "INCOMING";
  if (connection.status === "APPROVED") return t.connected;
  if (connection.status === "PENDING") return incoming ? t.incoming(name) : t.waiting(name);
  return incoming ? t.youDeclined(name) : t.declined(name);
}

/** The next step towards someone's contact details, whoever is looking. */
export function RequestPanel({ person }: { person: DirectoryRecord }) {
  const { t } = useLocale();
  const { request, profile, signIn } = t.account;
  const { ready, account, connectionWith, openPanel } = useAccount();
  const connection = connectionWith(person.person_id);
  const name = person.first_name;

  function content() {
    if (!account) {
      return <Prompt text={request.guest(name)} action={signIn} onAction={() => openPanel("auth")} />;
    }
    if (!account.person) {
      return (
        <Prompt text={request.unfinished(name)} action={profile.create} onAction={() => openPanel("profile")} />
      );
    }
    if (account.person.person_id === person.person_id) {
      return <Prompt text={request.self} action={request.edit} onAction={() => openPanel("profile")} />;
    }
    if (!connection) return <RequestComposer person={person} creditsLeft={account.credits_left} />;
    return (
      <div className="space-y-3">
        <p role="status" className="text-sm font-semibold text-pretty">{headline(connection, request)}</p>
        {connection.message && connection.status !== "APPROVED" && (
          <blockquote className="rounded-xl bg-background/70 px-3.5 py-2.5 text-sm leading-relaxed text-pretty break-words">
            {connection.message}
          </blockquote>
        )}
        <ConnectionActions connection={connection} />
      </div>
    );
  }

  if (!ready) return <div aria-hidden className="mt-4 h-20 animate-pulse rounded-2xl bg-fill" />;
  return <div className="mt-4 rounded-2xl border border-line bg-fill/60 p-4">{content()}</div>;
}
