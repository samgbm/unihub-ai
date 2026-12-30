import { ERROR_CODES, type ErrorCode } from "./account";
import { recordCall } from "./telemetry";

const TIMEOUT_MS = 10_000;

/** A failed request, with a code that has a message in i18n. */
export class RequestError extends Error {
  constructor(readonly code: ErrorCode) {
    super(code);
  }
}

export const errorCode = (error: unknown): ErrorCode =>
  error instanceof RequestError ? error.code : "UNAVAILABLE";

/** Fetches JSON from our own API and keeps the response for the payload inspector. */
export async function fetchJson<T>(path: string, init?: RequestInit, timeoutMs = TIMEOUT_MS): Promise<T> {
  const started = performance.now();
  const response = await fetch(path, { signal: AbortSignal.timeout(timeoutMs), ...init });
  const body = await response.json();
  recordCall({
    method: init?.method ?? "GET",
    path,
    status: response.status,
    durationMs: Math.round(performance.now() - started),
    body,
  });
  if (!response.ok) {
    throw new RequestError(ERROR_CODES.find((code) => code === body?.error) ?? "UNAVAILABLE");
  }
  return body;
}

export const sendJson = <T>(path: string, method: "POST" | "PUT" | "PATCH", body: unknown) =>
  fetchJson<T>(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
