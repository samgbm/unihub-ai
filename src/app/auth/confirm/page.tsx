import type { Metadata } from "next";
import { ConfirmSignIn } from "@/components/ConfirmSignIn";

// The address holds a one-time token, so it must not travel on in a Referer header.
export const metadata: Metadata = { referrer: "no-referrer", robots: { index: false } };

type Props = { searchParams: Promise<{ token_hash?: string }> };

/**
 * University mail scanners open every link in an email, which would use up a one-time token
 * before its owner clicks. Waiting for a button press keeps the token intact.
 */
export default async function ConfirmPage({ searchParams }: Props) {
  const { token_hash = "" } = await searchParams;
  return <ConfirmSignIn tokenHash={token_hash} />;
}
