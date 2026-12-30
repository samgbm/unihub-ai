import type { ReactNode } from "react";

type ProfileSectionProps = { title: string; action?: ReactNode; children: ReactNode };

export function ProfileSection({ title, action, children }: ProfileSectionProps) {
  return (
    <section className="mt-7">
      <div className="mb-2.5 flex items-center justify-between gap-4">
        <h3 className="text-sm font-semibold">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}
