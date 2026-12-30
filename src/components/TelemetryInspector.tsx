"use client";

import { Braces } from "lucide-react";
import { useState } from "react";
import { FALLBACK_MODEL } from "@/lib/ai/plan";
import type { AskAnswer } from "@/lib/ai/querySchema";
import { cn } from "@/lib/cn";
import { type ApiCall, closeInspector, openInspector, useTelemetry } from "@/lib/telemetry";
import { countContacts, JsonView } from "./JsonView";
import { useLocale } from "./locale-provider";
import { SlideOver } from "./SlideOver";

type Record = { person_id?: string };

/** The part of a response about one person, wherever each route puts it. */
function recordOf(call: ApiCall, personId?: string): Record | undefined {
  const body = call.body as { data?: Record[]; results?: Record[]; unmasked?: Record | null };
  return [...(body?.data ?? []), ...(body?.results ?? []), ...(body?.unmasked ? [body.unmasked] : [])].find(
    (record) => record.person_id === personId,
  );
}

const chip = "rounded-full px-2.5 py-1 text-xs font-medium tabular-nums";
const tab =
  "h-8 rounded-full px-3 text-xs font-medium text-zinc-400 transition-colors duration-200 hover:text-white aria-pressed:bg-white/12 aria-pressed:text-white";

function CallDetails({ call, personId }: { call: ApiCall; personId?: string }) {
  const { inspector, } = useLocale().t.account;
  const { keywords } = useLocale().t.ask;
  const record = recordOf(call, personId);
  const [whole, setWhole] = useState(false);
  const value = record && !whole ? record : call.body;
  const { masked, unmasked } = countContacts(value);
  const answer = call.path === "/api/ai-search" && call.status === 200 ? (call.body as AskAnswer) : null;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-4 py-3">
        <span className={cn(chip, call.status < 400 ? "bg-white/10" : "bg-red-400/20 text-red-200")}>
          {call.status}
        </span>
        <span className={cn(chip, "bg-white/10")}>{call.durationMs}ms</span>
        <span className={cn(chip, "bg-emerald-400/15 text-emerald-200")}>{inspector.masked(masked)}</span>
        <span className={cn(chip, "bg-amber-400/15 text-amber-200")}>{inspector.unmasked(unmasked)}</span>
        {record && (
          <span className="ml-auto flex">
            <button type="button" aria-pressed={!whole} onClick={() => setWhole(false)} className={tab}>
              {inspector.record}
            </button>
            <button type="button" aria-pressed={whole} onClick={() => setWhole(true)} className={tab}>
              {inspector.whole}
            </button>
          </span>
        )}
      </div>
      <div className="flex-1 overflow-y-auto overscroll-contain">
        {answer && (
          <section className="border-b border-white/10">
            <h3 className="flex justify-between gap-4 px-4 pt-3 text-xs font-semibold text-zinc-200">
              {inspector.plan}
              <span className="font-normal text-zinc-400 tabular-nums">
                {answer.model === FALLBACK_MODEL ? keywords : answer.model}, {inspector.planned(Math.round(answer.planMs))}
              </span>
            </h3>
            <JsonView value={answer.plan} />
          </section>
        )}
        <JsonView key={String(whole)} value={value} />
      </div>
    </>
  );
}

/** Shows what the API really sent, so masking can be checked rather than believed. */
export function TelemetryInspector() {
  const { inspector: t } = useLocale().t.account;
  const { calls, inspector } = useTelemetry();
  const [picked, setPicked] = useState<number>();
  const call =
    calls.find(({ id }) => id === picked) ??
    calls.find((candidate) => recordOf(candidate, inspector.personId)) ??
    calls[0];

  return (
    <>
      <button
        type="button"
        aria-label={t.open}
        onClick={() => openInspector()}
        className="fixed right-4 bottom-4 z-10 flex h-11 items-center gap-2 rounded-full border border-line bg-background/80 px-4 text-sm font-medium shadow-lg shadow-black/10 backdrop-blur-md transition-[background-color,scale] duration-200 hover:bg-fill active:scale-[0.97] max-sm:w-11 max-sm:justify-center max-sm:px-0"
      >
        <Braces aria-hidden className="size-4 shrink-0" />
        <span className="max-sm:hidden">{t.open}</span>
      </button>
      <SlideOver
        open={inspector.open}
        onClose={() => {
          setPicked(undefined);
          closeInspector();
        }}
        side="right"
        label={t.title}
        className="max-w-[640px] bg-zinc-950 text-zinc-100"
      >
        <div className="flex h-full flex-col">
          <div className="px-4 pt-4 pb-3">
            <h2 className="text-lg font-semibold tracking-tight">{t.title}</h2>
            <p className="mt-1 max-w-[52ch] pr-8 text-sm text-pretty text-zinc-400">{call ? t.body : t.empty}</p>
          </div>
          <div className="flex shrink-0 gap-1 overflow-x-auto border-b border-white/10 px-3 pb-3 [scrollbar-width:none]">
            {calls.map(({ id, method, path }) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === call?.id}
                onClick={() => setPicked(id)}
                className={cn(tab, "max-w-56 shrink-0 truncate font-mono")}
              >
                {method} {path.replace("/api", "").replace(/=([0-9a-f]{8})[0-9a-f-]{28}/, "=$1")}
              </button>
            ))}
          </div>
          {call && <CallDetails key={call.id} call={call} personId={inspector.personId} />}
        </div>
      </SlideOver>
    </>
  );
}
