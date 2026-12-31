"use client";

import { Braces } from "lucide-react";
import { useContact } from "@/hooks/use-contact";
import type { DirectoryRecord } from "@/lib/directory";
import { openInspector } from "@/lib/telemetry";
import { useAccount } from "./AccountProvider";
import { ContactDetails } from "./ContactDetails";
import { useLocale } from "./locale-provider";
import { LockedMedia } from "./LockedMedia";
import { PortfolioGallery } from "./PortfolioGallery";
import { ProfileSection } from "./ProfileSection";
import { RequestPanel } from "./RequestPanel";

/** Everything consent controls: contact details, the request itself, and private work. */
export function ContactSection({ person }: { person: DirectoryRecord }) {
  const { t } = useLocale();
  const { connectionWith } = useAccount();
  const approved = connectionWith(person.person_id)?.status === "APPROVED";
  const { contact, failed } = useContact(person.person_id, approved);

  return (
    <>
      <ProfileSection
        title={t.profile.contact}
        action={
          <button
            type="button"
            onClick={() => openInspector(person.person_id)}
            className="flex items-center gap-1.5 rounded-sm text-xs text-muted transition-colors duration-200 hover:text-foreground"
          >
            <Braces aria-hidden className="size-3.5" />
            {t.account.inspector.fromProfile}
          </button>
        }
      >
        <ContactDetails person={person} contact={contact} />
        {failed && <p role="alert" className="mt-2 text-sm text-offline">{t.account.request.loadFailed}</p>}
        <RequestPanel person={person} />
      </ProfileSection>
      {person.locked_media.length > 0 && (
        <ProfileSection title={t.profile.portfolio}>
          {contact ? <PortfolioGallery person={person} items={contact.portfolio} /> : <LockedMedia person={person} />}
        </ProfileSection>
      )}
    </>
  );
}
