"use client";

import { Inbox, UserRound } from "lucide-react";
import { DAILY_CREDITS } from "@/lib/account";
import { cn } from "@/lib/cn";
import { useAccount } from "./AccountProvider";
import { Avatar } from "./Avatar";
import { useLocale } from "./locale-provider";

const iconButton =
  "relative grid size-9 shrink-0 place-items-center rounded-full text-muted transition-colors duration-200 hover:bg-fill hover:text-foreground";

/** Sign in for visitors. Credits, requests and the profile for everyone else. */
export function AccountMenu() {
  const { t } = useLocale();
  const { ready, account, pending, openPanel } = useAccount();

  if (!ready) return <span aria-hidden className="h-9 w-20 animate-pulse rounded-full bg-fill" />;
  if (!account) {
    return (
      <button type="button" onClick={() => openPanel("auth")} className="btn btn-primary h-9 px-4">
        {t.account.signIn}
      </button>
    );
  }

  const { person, credits_left } = account;
  const inboxLabel = pending.length ? t.account.inbox.pending(pending.length) : t.account.inbox.title;

  return (
    <div className="flex shrink-0 items-center gap-1 sm:gap-2">
      {person && (
        <>
          <button
            type="button"
            onClick={() => openPanel("inbox")}
            title={t.account.credits(credits_left)}
            aria-label={t.account.credits(credits_left)}
            className="hidden h-9 items-center gap-2 rounded-full border border-line px-3 text-xs font-semibold tabular-nums transition-colors duration-200 hover:bg-fill sm:flex"
          >
            <span aria-hidden className="flex gap-0.5">
              {Array.from({ length: DAILY_CREDITS }, (_, index) => (
                <span
                  key={index}
                  className={cn(
                    "h-3 w-1 rounded-full transition-colors duration-200",
                    index < credits_left ? "bg-accent" : "bg-foreground/15",
                  )}
                />
              ))}
            </span>
            {credits_left}/{DAILY_CREDITS}
          </button>
          <button
            type="button"
            onClick={() => openPanel("inbox")}
            aria-label={inboxLabel}
            title={inboxLabel}
            className={iconButton}
          >
            <Inbox aria-hidden className="size-4.5" />
            {pending.length > 0 && (
              <span
                aria-hidden
                className="absolute -top-0.5 -right-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-accent px-1 text-[11px] font-semibold text-white tabular-nums ring-2 ring-background"
              >
                {pending.length}
              </span>
            )}
          </button>
        </>
      )}
      <button
        type="button"
        onClick={() => openPanel("profile")}
        aria-label={t.account.profile.open}
        title={t.account.profile.open}
        className={person ? "rounded-full transition-opacity duration-200 hover:opacity-80" : iconButton}
      >
        {person ? (
          <Avatar person={person} size={36} className="size-9 text-xs" />
        ) : (
          <UserRound aria-hidden className="size-4.5" />
        )}
      </button>
    </div>
  );
}
