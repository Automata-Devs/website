import type { Metadata } from "next";
import { Dashboard } from "./dashboard";

export const metadata: Metadata = {
  title: "Staff dashboard",
  description: "Where Automata Devs staff change the website, the bot and the Discord server.",
  robots: { index: false },
};

export default function Page() {
  return <Dashboard />;
}
