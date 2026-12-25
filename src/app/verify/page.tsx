import type { Metadata } from "next";
import { Verify } from "./verify";

export const metadata: Metadata = { title: "Verify", robots: { index: false } };

/** The bot sends new members here from the button under the rules. */
export default function Page() {
  return <div className="page sections"><Verify /></div>;
}
