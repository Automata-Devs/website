import type { Metadata } from "next";
import { Suspense } from "react";
import { SupportPage } from "./support";

export const metadata: Metadata = {
  title: "Support",
  description: "Answers about Automata Devs, or a support chat. An AI answers first, and staff join when it can’t help.",
};

export default function Page() {
  return <Suspense fallback={null}><SupportPage /></Suspense>;
}
