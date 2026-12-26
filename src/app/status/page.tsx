import type { Metadata } from "next";
import { Opening } from "@/components/opening";
import { StatusList } from "./status-list";

export const metadata: Metadata = { title: "Status", description: "Whether the Automata Devs website and Discord bot are up right now." };

export default function Status() {
  return (
    <div className="page sections">
      <Opening
        title={["Is it", "up?"]}
        icon="fast"
        text={<p>Live status of our website and Discord bot. This page checks again every minute.</p>}
      />
      <StatusList />
    </div>
  );
}
