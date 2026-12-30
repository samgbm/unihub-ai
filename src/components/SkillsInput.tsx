"use client";

import { X } from "lucide-react";
import { type KeyboardEvent, useState } from "react";
import { LIMITS } from "@/lib/account";
import { Field } from "./Field";
import { useLocale } from "./locale-provider";

type SkillsInputProps = { skills: string[]; onChange: (skills: string[]) => void };

export function SkillsInput({ skills, onChange }: SkillsInputProps) {
  const { profile } = useLocale().t.account;
  const [text, setText] = useState("");

  function add() {
    const known = new Set(skills.map((skill) => skill.toLowerCase()));
    const added = text
      .split(",")
      .map((skill) => skill.trim().slice(0, LIMITS.skill))
      .filter((skill) => skill && !known.has(skill.toLowerCase()));
    if (added.length > 0) onChange([...skills, ...new Set(added)].slice(0, LIMITS.skills));
    setText("");
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      add();
    } else if (event.key === "Backspace" && text === "" && skills.length > 0) {
      onChange(skills.slice(0, -1));
    }
  }

  return (
    <Field label={profile.skills} hint={`${profile.skillsHint} ${skills.length}/${LIMITS.skills}`}>
      {(id) => (
        <div className="field flex min-h-11 flex-wrap items-center gap-1.5 px-2 py-2 focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15">
          {skills.map((skill) => (
            <span
              key={skill}
              className="flex h-7 max-w-full items-center gap-0.5 rounded-full border border-line bg-background pr-0.5 pl-2.5 text-xs font-medium"
            >
              <span className="truncate">{skill}</span>
              <button
                type="button"
                onClick={() => onChange(skills.filter((item) => item !== skill))}
                aria-label={profile.removeSkill(skill)}
                className="grid size-6 place-items-center rounded-full text-muted transition-colors duration-200 hover:text-foreground"
              >
                <X aria-hidden className="size-3" />
              </button>
            </span>
          ))}
          <input
            id={id}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={onKeyDown}
            // Whatever was typed still counts when they move on without pressing Enter.
            onBlur={add}
            disabled={skills.length >= LIMITS.skills}
            autoComplete="off"
            className="h-7 min-w-24 flex-1 bg-transparent px-1.5 outline-none"
          />
        </div>
      )}
    </Field>
  );
}
