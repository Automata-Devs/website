"use client";

import { usePathname } from "next/navigation";
import { ViewTransition } from "react";

/** The old page fades back while the new one comes up. Project names travel between pages on their own. */
export const PageTransition = ({ children }: { children: React.ReactNode }) => (
  <ViewTransition key={usePathname()} enter="page" exit="page" default="none">
    <div>{children}</div>
  </ViewTransition>
);
