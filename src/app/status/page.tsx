import type { Metadata } from "next";
import { Opening } from "@/components/opening";
import { StatusList } from "./status-list";

export const metadata: Metadata = { title: "Status", description: "Whether the Automata Devs website, database, Discord and bot are up right now, and where each project stands." };

export default function Status() {
  return (
    <div className="page sections">
      <Opening
        title={["Is it", "up?"]}
        icon="fast"
        text={<p>Live status of the website, the database, Discord and our bot. Below that: what you can still use, where each project stands, and the latest releases.</p>}
      />
      <StatusList />
    </div>
  );
}
