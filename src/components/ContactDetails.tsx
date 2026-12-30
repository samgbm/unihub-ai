"use client";

import { Check, Copy, Mail, Phone } from "lucide-react";
import { useState } from "react";
import type { UnmaskedContact } from "@/lib/account";
import type { DirectoryRecord } from "@/lib/directory";
import { useLocale } from "./locale-provider";
import { MaskedValue } from "./MaskedValue";

function OpenValue({ icon: Icon, value, href }: { icon: typeof Mail; value: string; href: string }) {
  const { request } = useLocale().t.account;
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <p className="flex h-10 items-center gap-2.5 text-sm transition-[filter,opacity] duration-300 starting:opacity-0 starting:blur-sm">
      <Icon aria-hidden className="size-4 shrink-0 text-accent" />
      <a href={href} className="min-w-0 flex-1 truncate font-medium hover:underline">{value}</a>
      <button
        type="button"
        onClick={copy}
        aria-label={request.copy(value)}
        className="grid size-9 shrink-0 place-items-center rounded-full text-muted transition-colors duration-200 hover:bg-fill hover:text-foreground"
      >
        {copied ? <Check aria-hidden className="size-4 text-online" /> : <Copy aria-hidden className="size-4" />}
      </button>
    </p>
  );
}

/** Real contact details once both people agreed. Otherwise the values the database masked. */
export function ContactDetails({ person, contact }: { person: DirectoryRecord; contact?: UnmaskedContact }) {
  const { t } = useLocale();

  if (contact) {
    return (
      <div className="rounded-2xl border border-line py-1 pr-1.5 pl-4">
        <OpenValue icon={Mail} value={contact.email} href={`mailto:${contact.email}`} />
        {contact.phone_number && (
          <OpenValue
            icon={Phone}
            value={contact.phone_number}
            href={`tel:${contact.phone_number.replace(/[^\d+]/g, "")}`}
          />
        )}
      </div>
    );
  }
  return (
    <div className="space-y-1.5">
      <MaskedValue label={t.directory.maskedEmail} value={person.masked_email} />
      {person.masked_phone && (
        <MaskedValue label={t.directory.maskedPhone} value={person.masked_phone} />
      )}
    </div>
  );
}
