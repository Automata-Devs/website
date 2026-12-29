"use client";

import { Accordion } from "@base-ui/react/accordion";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useId, useLayoutEffect, useState } from "react";
import { problems as signInProblems } from "@/app/staff/staff-status";
import { Icon } from "@/components/icon";
import { SiteLink } from "@/components/live";
import { Star } from "@/components/logo";
import { SupportThread } from "@/components/support-thread";
import { Button, buttonVariants } from "@/components/ui/button";
import { box } from "@/components/ui/field";
import { Empty } from "@/components/ui/states";
import { useMe } from "@/lib/live";
import { site } from "@/lib/site";
import { articles, type Article } from "@/lib/support-help";
import type { IconName } from "@/lib/icons";

const topics: { id: string; name: string; icon: IconName; about: string }[] = [
  { id: "about", name: "Automata Devs", icon: "people", about: "Who we are, our projects and our code" },
  { id: "help", name: "Getting help", icon: "question", about: "The chat, Discord and email" },
  { id: "community", name: "The community", icon: "discord", about: "The server, staff and appeals" },
  { id: "website", name: "This website", icon: "home", about: "Signing in, status and your data" },
];

const matches = (article: Article, query: string) => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const hay = `${article.title} ${article.answer} ${article.topic}`.toLowerCase();
  return words.every((word) => hay.includes(word));
};

/** A help centre: search, topics, common questions, then a way to talk to us. The chat opens from here. */
export function SupportPage() {
  const me = useMe();
  const problem = useSearchParams().get("problem");
  const [chatOpen, setChatOpen] = useState(false);
  useEffect(() => {
    const sync = () => setChatOpen(location.hash === "#chat");
    sync();
    addEventListener("hashchange", sync);
    return () => removeEventListener("hashchange", sync);
  }, []);
  // The button to the chat is at the end of a long page, and the chat is a short one
  useLayoutEffect(() => { if (chatOpen) scrollTo({ top: 0, behavior: "instant" }); }, [chatOpen]);
  if (chatOpen) return <SupportChat />;
  return <HelpCentre signedIn={!!me.name} waiting={me.picture === undefined && !me.failed} problem={problem} />;
}

function HelpCentre({ signedIn, waiting, problem }: { signedIn: boolean; waiting: boolean; problem: string | null }) {
  const search = useId();
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<string>();
  const [open, setOpen] = useState<string>();
  // A search result can point at one question. Show that question, and open it.
  useEffect(() => {
    const show = () => {
      const id = location.hash.slice(1);
      if (!articles.some((article) => article.id === id)) return;
      setQuery("");
      setTopic(undefined);
      setOpen(id);
    };
    show();
    addEventListener("hashchange", show);
    return () => removeEventListener("hashchange", show);
  }, []);
  // The answer opens after the hash is read, so scroll once that question is on the page.
  useEffect(() => {
    if (open) document.getElementById(open)?.scrollIntoView({ block: "center" });
  }, [open]);
  // A search looks through every question. A topic only narrows the list while the search is empty.
  const found = articles.filter((article) => (query || !topic || article.topic === topic) && matches(article, query));
  const start = signedIn ? "#chat" : "/login?to=/support%23chat";

  return (
    <div className="page sections">
      <section className="text-center">
        <h1 className="rise text-page">How can we help?</h1>
        <p className="rise mx-auto mt-4 max-w-[42ch] font-sub text-item [--i:2]">Search the answers, pick a topic, or start a chat. An AI answers first, and staff join when it can’t help.</p>
        <label className="rise relative mx-auto mt-8 block max-w-2xl [--i:3]">
          <span className="sr-only">Search support</span>
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2" />
          <input id={search} value={query} onChange={(e) => { setQuery(e.target.value); if (e.target.value) setTopic(undefined); }} placeholder="Search the questions" className={`${box} py-4 pl-12 text-left`} />
        </label>
        {problem && signInProblems[problem] && <p className="mt-4 font-bold">{signInProblems[problem]}</p>}
      </section>

      <section>
        <h2 className="text-section">Browse by topic</h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {topics.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => setTopic(topic === item.id ? undefined : item.id)} aria-pressed={topic === item.id}
                className={`flex h-full w-full cursor-pointer items-start gap-4 rounded-panel border-2 p-5 text-left transition-[background-color,scale] duration-300 ease-glide hover:scale-102 active:scale-98 ${topic === item.id ? "border-foreground bg-foreground text-background" : "border-foreground bg-card"}`}>
                <Icon name={item.icon} className="mt-0.5 size-8 shrink-0" />
                <span>
                  <span className="block font-bold">{item.name}</span>
                  <span className={`mt-1 block text-base ${topic === item.id ? "text-background/80" : "text-muted-foreground"}`}>{item.about}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-section">{query || topic ? "Answers" : "Common questions"}</h2>
        {found.length ? (
          <Accordion.Root key={open ?? "closed"} defaultValue={open ? [open] : undefined} className="mt-6 border-b-2 border-foreground">
            {found.map((article) => (
              <Accordion.Item key={article.id} id={article.id} value={article.id} className="scroll-mt-24 border-t-2 border-foreground">
                <Accordion.Header>
                  <Accordion.Trigger className="group flex w-full cursor-pointer items-center gap-4 py-5 text-left">
                    <span className="min-w-0 flex-1 text-item">{article.title}</span>
                    <Star className="size-6 shrink-0 transition-[rotate,scale] duration-350 ease-glide group-aria-expanded:scale-140 group-aria-expanded:rotate-90" />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Panel className="h-(--accordion-panel-height) overflow-hidden transition-[height] duration-350 ease-glide data-ending-style:h-0 data-starting-style:h-0">
                  <p className="max-w-[68ch] pb-5 text-muted-foreground">{article.answer}</p>
                  {article.href && <p className="pb-5">{article.href.startsWith("/") ? <Link href={article.href} className="underline underline-offset-4">Read more</Link> : <a href={article.href} className="underline underline-offset-4">Read more</a>}</p>}
                </Accordion.Panel>
              </Accordion.Item>
            ))}
          </Accordion.Root>
        ) : (
          <div className="mt-6">
            <Empty
              compact
              icon="search"
              title={query ? `Nothing matches “${query.trim()}”` : "Nothing in this topic yet"}
              text={query ? "Check the spelling, try a shorter word, or browse a topic instead." : "There are no questions in this topic yet. Show every question to look somewhere else."}
              action={query
                ? <Button variant="outline" onClick={() => setQuery("")}>Clear the search</Button>
                : <Button variant="outline" onClick={() => setTopic(undefined)}>Show every question</Button>}
            />
          </div>
        )}
      </section>

      <section className="rounded-panel bg-card p-6 md:p-10">
        <h2 className="text-section">Still need help?</h2>
        <p className="mt-3 max-w-[52ch] text-muted-foreground">Start a chat on this page. You can also ask in Discord, or email us.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          {waiting ? null : signedIn
            ? <a href={start} className={buttonVariants({ size: "lg" })}><Icon name="messages" />Open the chat</a>
            : <a href={start} className={buttonVariants({ size: "lg" })}><Icon name="discord" />Sign in to chat</a>}
          <SiteLink to="discord" className={buttonVariants({ size: "lg", variant: "outline" })}><Icon name="discord" />Ask on Discord</SiteLink>
          <a href={`mailto:${site.email}`} className={buttonVariants({ size: "lg", variant: "outline" })}><Icon name="mail" />Email us</a>
        </div>
      </section>
    </div>
  );
}

/** One support chat: the visitor, the assistant, and staff once they join. A refresh starts a new session. */
function SupportChat() {
  const me = useMe();
  const problemQuery = useSearchParams().get("problem");
  if (!me.failed && me.picture !== undefined && !me.name) {
    return (
      <div className="page sections">
        <h1 className="text-page">Sign in to chat</h1>
        <p className="mt-4 max-w-[42ch] font-sub text-item">Use Discord. You don’t have to be in our server.</p>
        {problemQuery && signInProblems[problemQuery] && <p className="mt-4 font-bold">{signInProblems[problemQuery]}</p>}
        <a href="/login?to=/support%23chat" className={`${buttonVariants()} mt-8`}><Icon name="discord" />Log in with Discord</a>
        <p className="mt-6"><a href="/support" className="underline underline-offset-4">Back to support</a></p>
      </div>
    );
  }
  return (
    <div className="page flex h-[calc(100svh-4.5rem)] flex-col gap-3 py-4 md:h-[calc(100svh-5rem)] md:py-6">
      <div>
        <p><a href="/support" className="underline underline-offset-4">Back to support</a></p>
        <h1 className="mt-1 text-section">Support chat</h1>
      </div>
      <SupportThread />
    </div>
  );
}
