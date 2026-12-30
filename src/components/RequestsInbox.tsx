"use client";

import { Inbox } from "lucide-react";
import type { Connection } from "@/lib/account";
import { useAccount } from "./AccountProvider";
import { Avatar } from "./Avatar";
import { ConnectionActions } from "./ConnectionActions";
import { useLocale } from "./locale-provider";
import { SlideOver } from "./SlideOver";

function ConnectionRow({ connection }: { connection: Connection }) {
  const { locale, t } = useLocale();
  const { openProfile } = useAccount();
  const { peer, message, status, direction, purpose, created_at } = connection;
  const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" });

  return (
    <li className="p-4">
      <button
        type="button"
        onClick={() => openProfile(peer.person_id)}
        className="flex w-full items-center gap-3 rounded-lg text-left"
      >
        <Avatar person={peer} size={44} className="size-11 text-sm" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{peer.first_name} {peer.last_name}</span>
          <span className="block truncate text-xs text-muted">
            {peer.university_code}, {t.account.request.purposes[purpose].toLowerCase()}
          </span>
        </span>
        <span className="shrink-0 text-right text-xs text-muted">
          <span className="block">{date.format(new Date(created_at))}</span>
          {direction === "OUTGOING" && status !== "APPROVED" && (
            <span className="block font-medium">{t.account.inbox.sentStatus[status]}</span>
          )}
        </span>
      </button>
      {message && status === "PENDING" && (
        <p className="mt-3 text-sm leading-relaxed text-pretty break-words">{message}</p>
      )}
      <div className="mt-3 empty:hidden">
        <ConnectionActions connection={connection} />
      </div>
    </li>
  );
}

function Group({ title, connections }: { title: string; connections: Connection[] }) {
  if (connections.length === 0) return null;
  return (
    <section className="mt-7">
      <h3 className="mb-2.5 text-sm font-semibold">{title}</h3>
      <ul className="divide-y divide-line rounded-2xl border border-line">
        {connections.map((connection) => (
          <ConnectionRow key={connection.request_id} connection={connection} />
        ))}
      </ul>
    </section>
  );
}

/** Every request the signed-in person has sent or received. */
export function RequestsInbox() {
  const { inbox, credits } = useLocale().t.account;
  const { account, connections, pending, panel, closePanel } = useAccount();
  const shared = connections.filter(({ status }) => status === "APPROVED");
  const sent = connections.filter((c) => c.direction === "OUTGOING" && c.status !== "APPROVED");
  const nothing = pending.length + shared.length + sent.length === 0;

  return (
    <SlideOver
      open={panel === "inbox"}
      onClose={closePanel}
      side="right"
      label={inbox.title}
      className="max-w-[440px]"
    >
      <div className="h-full overflow-y-auto overscroll-contain px-6 pt-5 pb-10">
        <h2 className="pr-10 text-2xl font-semibold tracking-tight">{inbox.title}</h2>
        <p className="mt-1 text-sm text-muted tabular-nums">{credits(account?.credits_left ?? 0)}</p>
        <Group title={inbox.incoming} connections={pending} />
        <Group title={inbox.connected} connections={shared} />
        <Group title={inbox.outgoing} connections={sent} />
        {nothing && (
          <div className="mt-20 text-center">
            <Inbox aria-hidden className="mx-auto size-8 text-muted" />
            <p className="mt-4 text-lg font-semibold tracking-tight">{inbox.empty}</p>
            <p className="mx-auto mt-1 max-w-[30ch] text-sm text-pretty text-muted">{inbox.emptyBody}</p>
          </div>
        )}
      </div>
    </SlideOver>
  );
}
