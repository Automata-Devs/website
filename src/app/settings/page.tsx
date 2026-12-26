import type { Metadata } from "next";
import { SettingsPage } from "./settings";

export const metadata: Metadata = {
  title: "Settings",
  description: "The Discord account this website knows, and where to sign out.",
  robots: { index: false },
};

export default function Page() {
  return <SettingsPage />;
}
