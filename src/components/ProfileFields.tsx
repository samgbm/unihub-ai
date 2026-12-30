"use client";

import { ACADEMIC_STATUSES, type AcademicStatus, LIMITS, type ProfileInput } from "@/lib/account";
import { FACULTY_CODES, facultiesOf, facultyNames, type University } from "@/lib/faculties";
import { Field, SwitchField } from "./Field";
import { LinkFields } from "./LinkFields";
import { useLocale } from "./locale-provider";
import { SkillsInput } from "./SkillsInput";

type ProfileFieldsProps = {
  draft: ProfileInput;
  /** Null for the admin, who may join any faculty. */
  university: University | null;
  onChange: (changes: Partial<ProfileInput>) => void;
};

export function ProfileFields({ draft, university, onChange }: ProfileFieldsProps) {
  const { locale, t } = useLocale();
  const { profile } = t.account;
  const input = "field h-11";

  return (
    <div className="mt-6 space-y-5">
      <div className="grid gap-5 sm:grid-cols-2 sm:gap-3">
        <Field label={profile.firstName}>
          {(id) => (
            <input id={id} required maxLength={60} autoComplete="given-name" value={draft.first_name}
              onChange={(event) => onChange({ first_name: event.target.value })} className={input} />
          )}
        </Field>
        <Field label={profile.lastName}>
          {(id) => (
            <input id={id} required maxLength={60} autoComplete="family-name" value={draft.last_name}
              onChange={(event) => onChange({ last_name: event.target.value })} className={input} />
          )}
        </Field>
      </div>
      <Field label={profile.faculty}>
        {(id) => (
          <select id={id} required value={draft.faculty_code}
            onChange={(event) => onChange({ faculty_code: event.target.value })} className={input}>
            <option value="" disabled>{profile.choose}</option>
            {(university ? facultiesOf(university) : FACULTY_CODES).map((code) => (
              <option key={code} value={code}>{facultyNames[code][locale]}</option>
            ))}
          </select>
        )}
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={profile.status}>
          {(id) => (
            <select id={id} value={draft.academic_status}
              onChange={(event) => onChange({ academic_status: event.target.value as AcademicStatus })}
              className={input}>
              {ACADEMIC_STATUSES.map((status) => (
                <option key={status} value={status}>{t.academicStatus[status]}</option>
              ))}
            </select>
          )}
        </Field>
        <Field label={profile.year}>
          {(id) => (
            <input id={id} required type="number" inputMode="numeric" min={1950}
              max={new Date().getFullYear() + 1} value={draft.enrollment_year || ""}
              onChange={(event) => onChange({ enrollment_year: event.target.valueAsNumber || 0 })}
              className={input} />
          )}
        </Field>
      </div>
      <Field label={profile.bio} hint={`${profile.bioHint} ${draft.bio.length}/${LIMITS.bio}`}>
        {(id) => (
          <textarea id={id} rows={4} maxLength={LIMITS.bio} value={draft.bio}
            onChange={(event) => onChange({ bio: event.target.value })}
            className="field resize-none py-2.5 leading-relaxed" />
        )}
      </Field>
      <SkillsInput skills={draft.skills} onChange={(skills) => onChange({ skills })} />
      <LinkFields links={draft.links} onChange={(links) => onChange({ links })} />
      <Field label={profile.phone} hint={profile.phoneHint}>
        {(id) => (
          <input id={id} type="tel" autoComplete="tel" placeholder="+51 987 654 321"
            pattern="\+?[0-9][0-9 \(\)\-]{8,20}[0-9]" value={draft.phone_number ?? ""}
            onChange={(event) => onChange({ phone_number: event.target.value || null })} className={input} />
        )}
      </Field>
      <SwitchField label={profile.mentor} hint={profile.mentorHint} checked={draft.open_to_mentor}
        onChange={(open_to_mentor) => onChange({ open_to_mentor })} />
      <SwitchField label={profile.isPublic} hint={profile.isPublicHint} checked={draft.is_public}
        onChange={(is_public) => onChange({ is_public })} />
    </div>
  );
}
