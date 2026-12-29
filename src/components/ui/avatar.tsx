"use client";

import { useState } from "react";
import { Icon } from "@/components/icon";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * A round picture with a fallback. When the address is missing or the picture does not load, the initials
 * of the name take its place, or a person icon when there is no name. Give `label` only when no name is shown next to it.
 */
export function Avatar({ src, name, className = "size-10", label }: { src?: string | null; name?: string | null; className?: string; label?: string }) {
  const [failedSrc, setFailedSrc] = useState<string>();
  const failed = !!src && failedSrc === src;
  const letters = initials(name);
  if (!src || failed) {
    return (
      <span
        role={label ? "img" : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
        className={cn("grid shrink-0 place-items-center overflow-hidden rounded-full bg-card font-bold text-muted-foreground select-none", className)}
      >
        {letters || <Icon name="people" className="size-1/2" />}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- pictures come from Discord or our own Worker, so next/image can't resize them here.
    <img src={src} alt={label ?? ""} width={40} height={40} loading="lazy" decoding="async" onError={() => setFailedSrc(src)} className={cn("shrink-0 rounded-full bg-card object-cover", className)} />
  );
}
