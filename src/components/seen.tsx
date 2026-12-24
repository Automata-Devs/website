"use client";

import { useInView } from "motion/react";
import { useRef } from "react";

/** Holds back the entrance animations inside it (see globals.css) until it scrolls into view. */
export function Seen(props: React.ComponentProps<"div">) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  return <div ref={ref} data-wait={seen ? undefined : ""} {...props} />;
}
