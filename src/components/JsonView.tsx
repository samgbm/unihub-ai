"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { useLocale } from "./locale-provider";

const MAX_LINES = 250;

const MASKED = /^\s*"masked_(email|phone)": "/;
const UNMASKED = /^\s*"(email|phone_number)": "/;

type Kind = "masked" | "unmasked" | "plain";
const kindOf = (line: string): Kind =>
  MASKED.test(line) ? "masked" : UNMASKED.test(line) ? "unmasked" : "plain";

const lineStyle: Record<Kind, string> = {
  masked: "border-emerald-400 bg-emerald-400/10 text-emerald-200",
  unmasked: "border-amber-400 bg-amber-400/10 text-amber-200",
  plain: "border-transparent text-zinc-300",
};

/** Counts the contact values in a response, so its privacy can be read at a glance. */
export function countContacts(value: unknown) {
  const kinds = JSON.stringify(value, null, 2).split("\n").map(kindOf);
  return {
    masked: kinds.filter((kind) => kind === "masked").length,
    unmasked: kinds.filter((kind) => kind === "unmasked").length,
  };
}

/** Pretty-printed JSON with hidden and revealed contact values picked out. */
export function JsonView({ value }: { value: unknown }) {
  const { inspector } = useLocale().t.account;
  const [all, setAll] = useState(false);
  const lines = JSON.stringify(value, null, 2).split("\n");
  const shown = all ? lines : lines.slice(0, MAX_LINES);

  return (
    <>
      <pre className="py-3 font-mono text-xs leading-5">
        {shown.map((line, index) => (
          <code
            key={index}
            className={cn("block border-l-2 px-4 break-all whitespace-pre-wrap", lineStyle[kindOf(line)])}
          >
            {line}
          </code>
        ))}
      </pre>
      {shown.length < lines.length && (
        <button
          type="button"
          onClick={() => setAll(true)}
          className="mx-4 mb-4 h-9 rounded-full border border-white/15 px-4 text-xs font-medium text-zinc-200 transition-colors duration-200 hover:bg-white/10"
        >
          {inspector.showAll(lines.length)}
        </button>
      )}
    </>
  );
}
