import type { Metadata } from "next";
import { Suspense } from "react";
import { SupportPage } from "./support";

export const metadata: Metadata = {
  title: "Support",
  description: "Search answers about Automata Devs projects, or start a support chat. An AI answers first, and staff join when it can’t help.",
};

export default function Page() {
  return <Suspense fallback={null}><SupportPage /></Suspense>;
}
