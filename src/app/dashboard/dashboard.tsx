"use client";

import { Accordion } from "@base-ui/react/accordion";
import { Tabs } from "@base-ui/react/tabs";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { problems } from "@/app/staff/staff-status";
import { Icon } from "@/components/icon";
import { SiteLink } from "@/components/live";
import { useMe } from "@/lib/live";
import { useShown } from "@/components/loading";
import { Logo, Star } from "@/components/logo";
import { Menu, MenuGroup, MenuLink } from "@/components/menu";
import { Opening } from "@/components/opening";
import { TalkRoom } from "@/components/talks";
import { SignInNote } from "@/components/privacy-note";
import { Button, buttonVariants, choiceVariants } from "@/components/ui/button";
import { Bone, Problem, Skeleton } from "@/components/ui/states";
import { toast, Toaster } from "@/components/ui/toast";
import { all, panels, settingId, type AnyFeature, type Area, type Dashboard as Data } from "@/lib/dashboard";
import { follow } from "@/lib/follow";
import type { IconName } from "@/lib/icons";
import type { Values } from "@/lib/website";
import { AnalyticsPage } from "./analytics";
import { AppealsPage } from "./appeals";
import { AuditPage } from "./audit";
import { post, shut, trouble } from "./ask";
import { blank, MessagesPage } from "./messages";
import { SupportDesk } from "./support";
import { LeavePage } from "./leave";
import { MyLeavePage } from "./my-leave";
import { Swap } from "./motion";
import { Now, Overview } from "./overview";
import { ChatPage } from "./chat";
import { ApplicationsPage, MembersPage } from "./people";
import { SaveBar } from "@/components/save-bar";
import { channelsOf, Select, Setting } from "./setting";

type View = "overview" | "my-leave" | "talks" | "settings" | Area;
const views: Record<View, { label: string; icon: IconName; about: string }> = {
  overview: { label: "Overview", icon: "shield", about: "What needs you, how the server is doing, and what staff changed." },
  talks: { label: "Chats", icon: "messages", about: "People who wrote to you on the website. Only you and they can read a chat, and it is not sent to Discord." },
  "my-leave": { label: "Your leave", icon: "event", about: "Need some time off? Tell us when and why. You see the answer here, and our bot messages you too." },
  applications: { label: "Applications", icon: "apply", about: "Who wants to join the staff team." },
  leave: { label: "Leave requests", icon: "pending", about: "Who on the staff team asks for time off." },
  appeals: { label: "Appeals", icon: "gavel", about: "Who thinks a warning, timeout, kick or ban was wrong." },
  members: { label: "Members", icon: "people", about: "Everyone in the server, who is staff, and who is banned. Open someone to moderate them." },
  messages: { label: "Messages", icon: "messages", about: "Post in the server as the bot." },
  support: { label: "Support", icon: "question", about: "People who asked for help on the website. The AI answers first, and you join when it can’t." },
  analytics: { label: "Analytics", icon: "poll", about: "How the website and the server are growing." },
  audit: { label: "Audit log", icon: "list", about: "What staff did on the dashboard and with the bot. Entries stay for 90 days." },
  settings: { label: "Settings", icon: "settings", about: "The website, the staff application, the bot, the Discord server and who can open what here." },
  website: { label: "Website", icon: "style", about: "The words, links and projects on the website, and the staff application." },
  bot: { label: "Bot", icon: "bot", about: "What the bot does in the server." },
  server: { label: "Server", icon: "discord", about: "The settings of the Discord server itself." },
  access: { label: "Access", icon: "lock", about: "Which roles can open what here." },
};

const settings: View[] = ["website", "bot", "server", "access"];
const isSettings = (view: View) => view === "settings" || settings.includes(view);

/** Links to the sections. For menu.tsx they are normal links, because Next's don’t announce a new #hash. */
const Sections = ({ views: shown, current }: { views: View[]; current?: View }) => shown.map((v) => <MenuLink key={v} plain href={`#${v}`} icon={views[v].icon} here={v === current}>{views[v].label}</MenuLink>);

const Name = () => <p className="flex min-h-11 items-center gap-3 font-bold"><Logo className="w-12" />Staff dashboard</p>;

/** The dashboard's own surroundings: its menu beside it, or behind a button on a small screen. */
function Shell({ name, shown = [], view, children }: { name?: string; shown?: View[]; view?: View; children: React.ReactNode }) {
  const links = (
    <>
      {/* Settings is one entry, at the end of the list. Its parts are tabs on the page. */}
      <MenuGroup><Sections views={[...shown.filter((v) => !isSettings(v)), ...shown.filter(isSettings)]} current={view && isSettings(view) ? "settings" : view} /></MenuGroup>
      <MenuGroup title={name && `Signed in as ${name}`}>
        {/* Both load a page, so the browser asks first when a message wasn’t posted yet. */}
        <MenuLink plain href="/" icon="home">Back to the website</MenuLink>
        {name && <MenuLink plain href="/logout?to=dashboard" icon="logout">Sign out</MenuLink>}
      </MenuGroup>
      <MenuGroup>
        <MenuLink plain href="/impressum">Impressum</MenuLink>
        <MenuLink plain href="/privacy">Privacy</MenuLink>
        <MenuLink plain href="/terms">Terms</MenuLink>
      </MenuGroup>
    </>
  );
  return (
    <div className="flex min-h-svh flex-col side:flex-row">
      <header className="ink sticky top-0 z-40 side:h-svh side:w-76 side:shrink-0 side:overflow-y-auto">
        <div className="page flex h-18 items-center justify-between gap-4 side:hidden">
          <Name />
          {name && <Menu label="Dashboard">{links}</Menu>}
        </div>
        <div className="px-4 pb-6 max-side:hidden">
          <div className="flex h-24 items-center pl-4"><Name /></div>
          {name && <nav aria-label="Dashboard" className="grid gap-5">{links}</nav>}
        </div>
      </header>
      <main className="min-w-0 grow">{children}</main>
    </div>
  );
}

/** What people see who aren't in: no sections, only the way back. */
const Door = ({ children }: { children: React.ReactNode }) => (
  <div className="flex min-h-svh flex-col">
    <header className="ink">
      <div className="page flex h-18 items-center justify-between gap-4">
        <Name />
        <Link href="/" className={buttonVariants()}><Icon name="home" /><span className="sm:hidden">Website</span><span className="max-sm:hidden">Back to the website</span></Link>
      </div>
    </header>
    <main className="page sections">{children}</main>
  </div>
);

// Signing in forgets the #section. The Worker sends /leave to that one.
const SignIn = ({ children }: { children: React.ReactNode }) => <a href={`/login?to=${location.hash === "#my-leave" ? "/leave" : "dashboard"}`} className={buttonVariants({ size: "lg" })}><Icon name="discord" />{children}</a>;
const SwitchAccount = () => <a href="/logout?to=dashboard" className={buttonVariants({ size: "lg", variant: "outline" })}>Use another account</a>;

/** Puts the message of a feature in a channel, such as the button that opens a ticket. */
function PostPanel({ feature, server, dirty }: { feature: AnyFeature; server: Data["server"]; dirty: boolean }) {
  const [channel, setChannel] = useState("");
  const [posting, setPosting] = useState(false);
  const id = `${feature.id}-post`;
  const send = async () => {
    if (posting) return;
    setPosting(true);
    const answer = await post<{ ok: true }>("/dashboard/post", { feature: feature.id, channel });
    if ("error" in answer) toast.error(answer.error);
    else toast.ok("Posted");
    setPosting(false);
  };
  return (
    <div className="mt-6 grid gap-x-16 gap-y-3 border-t pt-6 md:grid-cols-2">
      <div>
        <label htmlFor={id} className="block font-bold">Post it in a channel</label>
        <p id={`${id}-hint`} className="max-w-[40ch] text-base text-muted-foreground">{dirty ? "Save your changes first." : "Members use this feature from that message."}</p>
      </div>
      <div className="grid justify-items-start gap-3">
        <div className="w-full"><Select id={id} aria-describedby={`${id}-hint`} value={channel} options={channelsOf(server)} onChange={setChannel} placeholder="Choose a channel" /></div>
        <Button variant="outline" loading={posting} disabled={!channel || dirty} onClick={send}>Post message</Button>
      </div>
    </div>
  );
}

/** One feature: a row that opens to its settings. */
function FeatureItem({ feature, data, draft, onDraft }: { feature: AnyFeature; data: Data; draft: Values; onDraft: (draft: Values) => void }) {
  const saved = data.values[feature.id];
  const dirty = Object.keys(draft).length > 0;

  const change = (id: string, value: Values[string]) => {
    const next = { ...draft, [id]: value };
    if (JSON.stringify(value) === JSON.stringify(saved[id])) delete next[id];
    onDraft(next);
  };

  return (
    <Accordion.Item value={feature.id} id={feature.id} className="scroll-mt-24 border-t-2 border-foreground">
      <Accordion.Header render={<h2 />}>
        <Accordion.Trigger className="group flex w-full cursor-pointer items-center gap-4 py-5 text-left md:gap-6">
          <Icon name={feature.icon} className="size-8" />
          <span className="min-w-0 flex-1">
            <span className="block text-item">{feature.name}</span>
            <span className="block text-body font-normal tracking-normal">{feature.about}</span>
          </span>
          <span className="shrink-0 text-base font-normal tracking-normal">{(dirty || "on" in saved) && <Swap>{dirty ? "Not saved" : saved.on ? "On" : "Off"}</Swap>}</span>
          <Star className="size-7 shrink-0 transition-[rotate,scale] duration-350 ease-glide group-aria-expanded:scale-140 group-aria-expanded:rotate-90" />
        </Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel className="h-(--accordion-panel-height) overflow-hidden transition-[height] duration-350 ease-glide data-ending-style:h-0 data-starting-style:h-0">
        {/* Room for the outlines, which the closing panel would cut off. */}
        <div className="px-2 pb-8 md:pl-14">
          {feature.fields.map((field) => (
            <Setting key={field.id} field={field} id={`${feature.id}-${field.id}`} value={field.id in draft ? draft[field.id] : saved[field.id]} server={data.server} onChange={(value) => change(field.id, value)} />
          ))}
          {panels.includes(feature.id) && <PostPanel feature={feature} server={data.server} dirty={dirty} />}
        </div>
      </Accordion.Panel>
    </Accordion.Item>
  );
}

const onHash = (listener: () => void) => {
  addEventListener("hashchange", listener);
  return () => removeEventListener("hashchange", listener);
};

function Panel({ data, setData, onShut }: { data: Data; setData: (change: (data: Data) => Data) => void; onShut: (answer: { error: string }) => void }) {
  const [drafts, setDrafts] = useState<Record<string, Values>>({});
  const [message, setMessage] = useState(blank);
  const hash = useSyncExternalStore(onHash, () => location.hash.slice(1), () => "");
  // Staff who can open nothing else still find their own leave here.
  const shown: View[] = [...(data.areas.length ? ["overview" as const] : []), "talks", ...(data.staff ? ["my-leave" as const] : []), ...data.areas.filter((a) => !settings.includes(a)), ...(data.areas.some((a) => settings.includes(a)) ? ["settings" as const] : [])];
  // #chat=<application> is the chat with an applicant. #with=<user> is a chat from the website.
  const chat = hash.startsWith("chat=") && shown.includes("applications") ? decodeURIComponent(hash.slice(5)) : null;
  const withId = /^with=\d{17,20}$/.test(hash) ? hash.slice(5) : null;
  const helpId = /^help=\d+$/.test(hash) ? Number(hash.slice(5)) : null;
  const me = useMe();
  const remembered = typeof localStorage === "undefined" ? "" : localStorage.getItem("dashboard-view") ?? "";
  const start = me.start === "last" ? remembered : me.start ?? "";
  // A search result can point at one setting, such as #welcome. #applications stays the list of people.
  const wanted = settingId(hash);
  const setting = wanted ? all.find((feature) => feature.id === wanted && data.areas.includes(feature.area)) : undefined;
  // An old link to one settings part, such as #bot, still opens it.
  const asked: View | undefined = setting ? "settings" : settings.includes(hash as View) ? hash as View : shown.find((v) => v === hash);
  const view = chat ? "applications" : withId ? "talks" : helpId && shown.includes("support") ? "support" : asked ?? shown.find((v) => v === start) ?? shown[0];
  const tabs = settings.filter((v) => data.areas.includes(v as Area));
  const [picked, setPicked] = useState<View>();
  // An old link such as #bot opens that tab. After that, the tab last chosen.
  const tab = setting && settings.includes(setting.area as View) ? setting.area as View : settings.includes(hash as View) ? hash as View : picked && tabs.includes(picked) ? picked : tabs[0];
  useEffect(() => {
    if (!setting) return;
    const item = document.getElementById(setting.id);
    item?.scrollIntoView({ block: "center" });
  }, [setting, view, tab]);
  useEffect(() => { if (me.start === "last" && !chat && !withId) localStorage.setItem("dashboard-view", isSettings(view) ? "settings" : view); }, [me.start, chat, withId, view]);
  const [saving, setSaving] = useState(false);
  const [lost, setLost] = useState<React.ReactNode>();
  const [retry, setRetry] = useState(0);
  const changed = all.filter(({ id }) => Object.keys(drafts[id] ?? {}).length);
  const unposted = !!(message.title || message.text || message.link || message.picture);

  useEffect(() => { scrollTo(0, 0); }, [view]);
  // Not while something is saved, so an older answer can't undo what was just saved. Drafts are apart and stay.
  const loaded = useRef(true);
  useEffect(() => {
    if (saving) return;
    // The first answer was there before this.
    const first = !loaded.current;
    loaded.current = false;
    return follow<Data>("/dashboard/settings", "counts", (answer, missed) => {
      if (!("error" in answer)) {
        setLost(undefined);
        // Without an answer from Discord its settings are missing, so the ones from before stay.
        return setData((now) => (answer.serverError && !now.serverError ? { ...answer, values: { ...now.values, ...answer.values }, serverError: undefined } : answer));
      }
      if (shut(answer.error)) return onShut(answer);
      if (missed > 1 || answer.error === "signin") setLost(trouble(answer.error));
    }, first);
  }, [saving, setData, onShut, retry]);
  useEffect(() => {
    if (!unposted) return;
    const ask = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", ask);
    return () => removeEventListener("beforeunload", ask);
  }, [unposted]);

  const send = async (feature: string, values: Values) => {
    const answer = await post<{ values: Values }>("/dashboard/settings", { feature, values });
    if ("error" in answer) return answer.error;
    // What someone typed while this was being saved stays a draft.
    setDrafts((drafts) => ({ ...drafts, [feature]: Object.fromEntries(Object.entries(drafts[feature] ?? {}).filter(([id, value]) => value !== values[id])) }));
    setData((data) => ({ ...data, values: { ...data.values, [feature]: answer.values } }));
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!changed.length || saving) return;
    setSaving(true);
    const saved: string[] = [];
    const problems: [name: string, problem: React.ReactNode][] = [];
    for (const { id, name } of changed) {
      const problem = await send(id, drafts[id]);
      if (problem) problems.push([name, problem]);
      else saved.push(name);
    }
    setSaving(false);
    if (saved.length) toast.ok("Saved", { description: saved.join(", ") });
    for (const [name, problem] of problems) toast.error(problem, { title: name });
  };

  return (
    <Shell name={data.user.name} shown={shown} view={view}>
      <div className={`page grid grid-cols-1 gap-10 pt-6 md:pt-10 ${changed.length ? "pb-44" : "pb-(--section)"}`}>
        {lost && <Problem compact title="The dashboard can’t refresh right now" text={lost} onRetry={() => { setLost(undefined); setRetry((n) => n + 1); }} />}
        {/* The key makes every section open anew. */}
        {chat ? <ChatPage key={chat} id={chat} /> : <>
        <div key={view} className={view === "overview" ? "grid items-center gap-x-10 gap-y-8 md:grid-cols-2" : ""}>
          <div className="min-w-0">
            <h1 className="text-name wrap-anywhere">
              {(view === "overview" ? ["Hello,", data.user.name] : [views[view].label]).map((line, i) => <span key={line} className="open-line"><span style={{ "--i": i } as React.CSSProperties}>{line} </span></span>)}
            </h1>
            <p className="rise mt-3 font-sub text-item [--i:2]">{views[view].about}</p>
          </div>
          {view === "overview" && <Now server={data.server} />}
        </div>
        {view === "overview" ? <Overview data={data} views={views} />
        : view === "applications" ? <ApplicationsPage server={data.server} />
        : view === "talks" ? <TalkRoom active={withId} href={(id) => (id ? `#with=${id}` : "#talks")} />
        : view === "my-leave" ? <MyLeavePage />
        : view === "leave" ? <LeavePage />
        : view === "appeals" ? <AppealsPage />
        : view === "members" ? <MembersPage server={data.server} />
        : view === "messages" ? <MessagesPage draft={message} setDraft={setMessage} />
        : view === "support" ? <SupportDesk active={helpId} href={(id) => (id ? `#help=${id}` : "#support")} />
        : view === "analytics" ? <AnalyticsPage />
        : view === "audit" ? <AuditPage server={data.server} partOf={(area) => views[area].label} />
        : (
          <form id="settings" onSubmit={save}>
            <Tabs.Root value={tab} onValueChange={(value) => setPicked(value as View)}>
              <Tabs.List activateOnFocus aria-label="Settings" className="mb-6 flex flex-wrap gap-2">
                {tabs.map((name) => <Tabs.Tab key={name} value={name} className={choiceVariants({ selected: tab === name })}>{views[name].label}</Tabs.Tab>)}
              </Tabs.List>
              {tabs.map((name) => (
                <Tabs.Panel key={name} value={name} keepMounted className="outline-none">
                  <p className="mb-6 text-muted-foreground">{views[name].about}</p>
                  {name === "server" && data.serverError && <p className="prose mb-6 flex items-start gap-2 font-bold"><Icon name="error" /><span>{data.serverError}</span></p>}
                  {/* Every tab stays in the page, so a change on one tab is still saved from another. */}
                  <Accordion.Root key={setting?.id ?? name} multiple defaultValue={setting?.area === name ? [setting.id] : name === "access" ? ["access"] : []} className="border-b-2 border-foreground">
                    {all.filter(({ area, id }) => area === name && data.values[id]).map((feature) => (
                      <FeatureItem key={feature.id} feature={feature} data={data} draft={drafts[feature.id] ?? {}} onDraft={(draft) => setDrafts((drafts) => ({ ...drafts, [feature.id]: draft }))} />
                    ))}
                  </Accordion.Root>
                </Tabs.Panel>
              ))}
            </Tabs.Root>
          </form>
        )}
        </>}
      </div>
      <SaveBar form="settings" count={changed.reduce((n, { id }) => n + Object.keys(drafts[id]).length, 0)} saving={saving} onUndo={() => setDrafts({})} />
      <Toaster />
    </Shell>
  );
}

/** What the first screen of the dashboard shows while its data comes in. The menu beside it is already there. */
function DashboardLoading({ show }: { show: boolean }) {
  return (
    <div aria-busy="true" className="page grid grid-cols-1 content-start gap-10 pt-6 md:pt-10">
      <Skeleton show={show} label="Loading the dashboard…">
        <div className="grid gap-4">
          <Bone className="h-14 w-2/3 max-w-lg rounded-2xl md:h-16" />
          <Bone className="h-6 w-1/2 max-w-md" />
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="grid gap-4 rounded-panel bg-card p-8">
            <Bone className="h-5 w-20 bg-background" />
            <Bone className="h-12 w-28 rounded-2xl bg-background" />
          </div>
          <div className="grid gap-4 rounded-panel bg-card p-8">
            <Bone className="h-5 w-24 bg-background" />
            <Bone className="h-12 w-32 rounded-2xl bg-background" />
          </div>
        </div>
      </Skeleton>
    </div>
  );
}

/** The staff dashboard. Who gets in is decided by worker/dashboard.js, which sends no settings to anyone else. */
export function Dashboard() {
  const [state, setState] = useState<{ data?: Data; error?: string; name?: string | null }>();
  const setData = useCallback((change: (data: Data) => Data) => setState((now) => now?.data && { data: change(now.data) }), []);
  const shown = useShown(!state);

  useEffect(() => {
    const stop = new AbortController();
    fetch("/dashboard/settings", { signal: AbortSignal.any([stop.signal, AbortSignal.timeout(20000)]) })
      .then(async (res) => (res.ok ? { data: (await res.json()) as Data } : ((await res.json()) as { error: string; name?: string | null })))
      .catch(() => ({ error: "failed" }))
      .then((answer) => stop.signal.aborted || setState(answer));
    return () => stop.abort();
  }, []);

  if (state?.data) return <Panel data={state.data} setData={setData} onShut={setState} />;

  if (!state) return <Shell><DashboardLoading show={shown} /></Shell>;

  const problem = state.error === "signin" ? new URLSearchParams(location.search).get("problem") : null;
  return (
    <Door>
      {state.error === "join" || problem === "join" ? (
          <Opening title={["Join the", "server", "first"]} icon="discord" text={<p>The dashboard is for staff of the Automata Devs server, and this account isn’t in it.</p>}
            actions={<><SiteLink to="discord" className={buttonVariants({ size: "lg" })}><Icon name="discord" />Join the server</SiteLink><SwitchAccount /></>} />
        ) : state.error === "access" ? (
          <Opening title={["Staff", "only"]} icon="lock" text={<p>You’re signed in as {state.name}, but your roles don’t open the dashboard. If they should, ask an administrator.</p>} actions={<SwitchAccount />} />
        ) : state.error === "signin" ? (
          <Opening title={["Staff", "dashboard"]} icon="shield" text={<p>{problem && Object.hasOwn(problems, problem) ? problems[problem] : "Ask for leave, and change the website, the bot and the Discord server. Your roles in the server decide what you can open."}</p>}
            actions={<><SignIn>Continue with Discord</SignIn><SignInNote /></>} />
        ) : <Opening title={["That", "didn’t", "work"]} icon="error" text={<p>Discord or our own server didn’t answer. Wait a moment and try again.</p>} actions={<Button size="lg" onClick={() => location.reload()}>Try again</Button>} />}
    </Door>
  );
}
