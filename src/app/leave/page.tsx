import type { Metadata } from "next";
import { LeavePage } from "./leave";

export const metadata: Metadata = { title: "Staff leave", robots: { index: false } };

export default function Page() {
  return <LeavePage />;
}
