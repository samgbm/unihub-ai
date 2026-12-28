"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { facultyHue } from "@/lib/faculties";

type AvatarProps = {
  person: {
    first_name: string;
    last_name: string;
    avatar_url: string | null;
    faculty_code: string;
  };
  /** Rendered width in pixels. Also set the size in `className`. */
  size: number;
  className?: string;
};

/** Decorative: the person's name is always written next to it. */
export function Avatar({ person, size, className }: AvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string>();
  const url = person.avatar_url;

  return (
    <span
      aria-hidden
      style={facultyHue(person.faculty_code)}
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-full bg-faculty font-semibold text-faculty",
        className,
      )}
    >
      {url && url !== failedUrl ? (
        <Image
          src={url}
          alt=""
          width={size}
          height={size}
          // Small SVGs from the avatar service; the optimizer has nothing to gain.
          unoptimized
          onError={() => setFailedUrl(url)}
          className="size-full object-cover"
        />
      ) : (
        `${person.first_name.charAt(0)}${person.last_name.charAt(0)}`
      )}
    </span>
  );
}
