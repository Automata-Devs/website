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
import { buttonVariants } from "@/components/ui/button";
import { box } from "@/components/ui/field";
import { useMe } from "@/lib/live";
import { site } from "@/lib/site";
import type { IconName } from "@/lib/icons";

type Article = { id: string; topic: string; title: string; answer: string; href?: string };

/** General questions about Automata Devs. How to use one project is on that project’s page. */
const articles: Article[] = [
  { id: "who", topic: "about", title: "What is Automata Devs?", answer: "Automata Devs is a game and software development community. We make bots, plugins, mods and apps for the places people already play, build and talk.", href: "/about" },
  { id: "projects", topic: "about", title: "Where can I find your projects?", answer: "They are listed on the projects page. Each project page says what it does, where it stands, and how to get it.", href: "/projects" },
  { id: "code", topic: "about", title: "Where is the source code?", answer: "On GitHub. Each project page links to its own code, so you can read what it does before you use it.", href: site.github },
  { id: "bug", topic: "about", title: "Where do I report a bug?", answer: "Open an issue on that project’s GitHub page, which is linked from the project page. You can also tell us in the support chat.", href: "/projects" },
  { id: "chat", topic: "help", title: "How does the support chat work?", answer: "Sign in with Discord. You don’t have to be in our server. An AI answers first and can be wrong. Ask for a person if it doesn’t help. Never send a password or a code." },
  { id: "discord", topic: "help", title: "Can I ask in Discord instead?", answer: "Yes. Join the server and ask there. The support chat on this page is for people who would rather not.", href: site.discord },
  { id: "email", topic: "help", title: "How do I email you?", answer: `Write to ${site.email}.`, href: `mailto:${site.email}` },
  { id: "join", topic: "community", title: "How do I join the Discord server?", answer: "Use the invite on the Join us page. On the server you can ask for help and talk to the people who make the projects.", href: "/join" },
  { id: "staff", topic: "community", title: "How do I join the staff team?", answer: "Staff roles are volunteer and unpaid. You apply on the staff page, and you need to be in our Discord server.", href: "/staff" },
  { id: "appeal", topic: "community", title: "I was warned, timed out, kicked or banned", answer: "You can appeal that decision on the appeals page. You can sign in there even if you are no longer in the server.", href: "/appeals" },
  { id: "account", topic: "website", title: "Do I need an account to use the website?", answer: "No. You can read every page without signing in. You sign in with Discord to use the support chat, apply for staff, appeal a decision, or save your settings." },
  { id: "status", topic: "website", title: "Is the website or the bot down?", answer: "The status page shows whether the website, the bot, Discord and the database are answering.", href: "/status" },
  { id: "data", topic: "website", title: "How do I get a copy of my data, or have it deleted?", answer: "Email us or message a moderator in Discord. Say whether you want a copy, a correction or a deletion, and give your Discord username. The privacy policy explains what we store.", href: "/privacy" },
];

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
  return <HelpCentre signedIn={!!me.name} waiting={me.picture === undefined} problem={problem} />;
}

function HelpCentre({ signedIn, waiting, problem }: { signedIn: boolean; waiting: boolean; problem: string | null }) {
  const search = useId();
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<string>();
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
          <Accordion.Root className="mt-6 border-b-2 border-foreground">
            {found.map((article) => (
              <Accordion.Item key={article.id} value={article.id} className="border-t-2 border-foreground">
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
        ) : <p className="mt-6 text-muted-foreground">Nothing matches that. Try another word, or start a chat.</p>}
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
  if (me.picture !== undefined && !me.name) {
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
