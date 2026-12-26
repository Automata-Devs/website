import type { Metadata } from "next";
import { NewsList } from "@/components/news-list";

export const metadata: Metadata = {
  title: "News",
  description: "What is new at Automata Devs: announcements and new versions of our projects.",
};

export default function News() {
  return (
    <div className="page sections">
      <section>
        <h1 className="rise open-rule py-1 pl-6 text-page md:pl-10">News</h1>
        <p className="rise prose mt-8 font-sub text-item [--i:2] md:pl-10 pl-6">
          Announcements from our Discord server and new versions of our projects, newest first.
        </p>
      </section>
      <NewsList />
    </div>
  );
}
