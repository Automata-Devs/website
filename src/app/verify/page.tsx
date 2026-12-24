import type { Metadata } from "next";
import { Proof } from "./proof";

export const metadata: Metadata = { title: "Member check", robots: { index: false }, referrer: "no-referrer" };

export default function Verify() {
  return <Proof />;
}
