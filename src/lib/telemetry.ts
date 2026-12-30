import { useSyncExternalStore } from "react";

/** One response as the browser received it. */
export type ApiCall = {
  id: number;
  method: string;
  path: string;
  status: number;
  durationMs: number;
  body: unknown;
};

type Inspector = { open: boolean; personId?: string };
type State = { calls: ApiCall[]; inspector: Inspector };

const KEPT = 8;
// The caller's own account is left out: it is not masked and proves nothing about others.
const INSPECTED = /^\/api\/(directory|unmask|ai-search)\b/;

let state: State = { calls: [], inspector: { open: false } };
let nextId = 1;
const listeners = new Set<() => void>();

function update(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

export function recordCall(call: Omit<ApiCall, "id">) {
  if (!INSPECTED.test(call.path)) return;
  update({ calls: [{ ...call, id: nextId++ }, ...state.calls].slice(0, KEPT) });
}

/** With a person, the inspector starts on the latest response that contains them. */
export const openInspector = (personId?: string) => update({ inspector: { open: true, personId } });
export const closeInspector = () => update({ inspector: { ...state.inspector, open: false } });

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

const getState = () => state;
export const useTelemetry = () => useSyncExternalStore(subscribe, getState, getState);
