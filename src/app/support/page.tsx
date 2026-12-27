import type { Metadata } from "next";
import { Suspense } from "react";
import { SupportPage } from "./support";

export const metadata: Metadata = {
  title: "Support",
  description: "Ask for help with an Automata Devs project. An AI answers first, and staff join when it can’t help.",
};

export default function Page() {
  return <Suspense fallback={null}><SupportPage /></Suspense>;
}
