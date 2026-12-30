"use client";

import type { Connection } from "@/lib/account";
import { useAction } from "@/hooks/use-action";
import { fetchJson, sendJson } from "@/lib/api-client";
import { useAccount } from "./AccountProvider";
import { ErrorText } from "./Field";
import { useLocale } from "./locale-provider";

/** What the signed-in person can do with a request, on either side and in any state. */
export function ConnectionActions({ connection }: { connection: Connection }) {
  const { request, errors } = useLocale().t.account;
  const { reload } = useAccount();
  const { busy, error, run } = useAction();
  const { request_id, direction, status, peer } = connection;
  const { account } = useAccount();
  const answerAsDummy =
    Boolean(account?.is_admin) && peer.is_dummy && direction === "OUTGOING" && status === "PENDING";

  const answer = (action: "APPROVE" | "DECLINE") =>
    run(async () => {
      await sendJson("/api/unmask", "PATCH", { requestId: request_id, action });
      await reload();
    });
  const withdraw = () =>
    run(async () => {
      await fetchJson(`/api/unmask?id=${request_id}`, { method: "DELETE" });
      await reload();
    });

  const incoming = direction === "INCOMING";
  const quiet = "btn btn-quiet h-9 px-4";
  if (!incoming && status === "DECLINED") return null;

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {answerAsDummy && (
          <p className="w-full text-xs text-pretty text-muted">{request.answerDummy}</p>
        )}
        {(incoming || answerAsDummy) && status !== "APPROVED" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => answer("APPROVE")}
            className={status === "PENDING" ? "btn btn-primary h-9 px-4" : quiet}
          >
            {status === "PENDING" ? request.accept : request.acceptAfterAll}
          </button>
        )}
        {(incoming || answerAsDummy) && status === "PENDING" && (
          <button type="button" disabled={busy} onClick={() => answer("DECLINE")} className={quiet}>
            {request.decline}
          </button>
        )}
        {status === "APPROVED" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => (incoming ? answer("DECLINE") : withdraw())}
            className={quiet}
          >
            {request.stop}
          </button>
        )}
        {!incoming && status === "PENDING" && !answerAsDummy && (
          <button type="button" disabled={busy} onClick={withdraw} className={quiet}>
            {request.withdraw}
          </button>
        )}
      </div>
      <ErrorText>{error && errors[error]}</ErrorText>
    </div>
  );
}
