import type { Metadata } from "next";
import { SettingsPage } from "./settings";

export const metadata: Metadata = {
  title: "Settings",
  description: "Choose the name this website uses, how it looks, the clock, and whether you appear on the About page.",
  robots: { index: false },
};

export default function Page() {
  return <SettingsPage />;
}
