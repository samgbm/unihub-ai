"use client";

import { Play } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import type { PortfolioItem } from "@/lib/account";
import { cn } from "@/lib/cn";

/** Fills its square parent with a photo, or with the first frame of a clip. */
export function MediaTile({ item }: { item: PortfolioItem }) {
  const [loaded, setLoaded] = useState(false);
  const look = cn(
    "absolute inset-0 size-full object-cover transition-opacity duration-200",
    !loaded && "opacity-0",
  );

  if (item.kind === "VIDEO") {
    return (
      <>
        {/* The time fragment makes Safari draw a frame before the clip is played. */}
        <video
          src={`${item.url}#t=0.1`}
          muted
          playsInline
          preload="metadata"
          tabIndex={-1}
          aria-hidden
          onLoadedData={() => setLoaded(true)}
          className={look}
        />
        <Play aria-hidden className="absolute top-2 right-2 size-4 fill-white text-white drop-shadow-md" />
      </>
    );
  }
  // Private files: the image optimizer has no session, so it could not fetch them.
  return <Image src={item.url} alt="" fill unoptimized onLoad={() => setLoaded(true)} className={look} />;
}
