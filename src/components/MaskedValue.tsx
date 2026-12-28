import { Lock } from "lucide-react";

/** A contact value the database has already masked. The lock says why it looks that way. */
export function MaskedValue({ label, value }: { label: string; value: string }) {
  return (
    <p className="flex min-w-0 items-center gap-1.5 text-sm text-muted">
      <Lock aria-hidden className="size-3.5 shrink-0" />
      <span className="sr-only">{label}</span>
      <span className="truncate">{value}</span>
    </p>
  );
}
