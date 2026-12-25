import type { Metadata } from "next";
import { AppealsPage } from "./appeals";

export const metadata: Metadata = {
  title: "Appeals",
  description: "Do you think a warning, timeout, kick or ban in the Automata Devs server was wrong? See it here and appeal it.",
};

export default function Page() {
  return <AppealsPage />;
}
