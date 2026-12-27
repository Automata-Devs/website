import type { Metadata } from "next";
import { StatusList } from "./status-list";

export const metadata: Metadata = { title: "Status", description: "Whether the Automata Devs website, database, Discord and bot are up right now, and where each project stands." };

export default function Status() {
  return (
    <div className="page py-10 md:py-14">
      <StatusList />
    </div>
  );
}
