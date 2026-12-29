"use client";

import { useEffect, useRef, useState } from "react";

export const Ring = ({ className = "size-12" }: { className?: string }) => (
  <svg aria-hidden viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="4" className={`load-ring ${className}`}>
    <circle cx="24" cy="24" r="21" opacity="0.12" />
    <circle cx="24" cy="24" r="21" pathLength="100" strokeLinecap="round" className="load-arc" />
  </svg>
);

/**
 * Whether a loading look should show now. It waits half a second before it shows, so a fast answer
 * does not flash it, and once shown it stays for at least 200ms, so it does not blink.
 * `active` is whether something is still loading.
 */
export function useShown(active: boolean, delay = 500, min = 200) {
  const [shown, setShown] = useState(false);
  const since = useRef(0);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (active && !shown) {
      timer = setTimeout(() => {
        since.current = Date.now();
        setShown(true);
      }, delay);
    } else if (!active && shown) {
      timer = setTimeout(() => setShown(false), Math.max(0, min - (Date.now() - since.current)));
    }
    return () => clearTimeout(timer);
  }, [active, shown, delay, min]);
  return shown;
}

/** What stands there while something loads. It keeps its room from the start, and the ring shows after half a second. */
export const Loading = ({ className = "py-10", label = "Loading…" }: { className?: string; label?: string }) => {
  const show = useShown(true);
  return (
    <div role="status" aria-live="polite" className={`flex items-center justify-center transition-opacity duration-200 ${show ? "opacity-100" : "opacity-0"} ${className}`}>
      <Ring />
      <p className="sr-only">{label}</p>
    </div>
  );
};
