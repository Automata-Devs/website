"use client";

import { useId, useState } from "react";
import { Icon } from "@/components/icon";
import { Ring, useShown } from "@/components/loading";
import { Mentions } from "@/components/mentions";
import { Avatar } from "@/components/ui/avatar";
import { Button, choiceVariants } from "@/components/ui/button";
import { box, cover, Tick } from "@/components/ui/field";
import { Empty, Problem, RowsSkeleton, Skeleton } from "@/components/ui/states";
import type { Action, Banned, Bans, Can, Case, Dashboard, Members, Person } from "@/lib/dashboard";
import { dateOf, textOf } from "@/lib/format";
import { Choice, happened, Reason, Sure, useAct } from "./act";
import { Status, useAnswer, when } from "./ask";
import { Desk, DetailHead, Row, Tag } from "./desk";
import { Glide } from "./motion";
import { rolesOf, Select } from "./setting";

type Server = Dashboard["server"];

const options = (list: [number, string][]) => list.map(([value, label]) => ({ value: String(value), label }));
const lengths = options([[10, "10 minutes"], [60, "1 hour"], [1440, "1 day"], [10080, "7 days"], [40320, "28 days"]]);
const banLengths = options([[0, "For good"], [1440, "1 day"], [10080, "7 days"], [43200, "30 days"], [129600, "90 days"], [525600, "1 year"]]);
const wipes = options([[0, "No"], [1, "From the last hour"], [24, "From the last day"], [168, "From the last 7 days"]]);

const appealed = { open: "Appeal open.", accepted: "Taken back after an appeal.", denied: "Appeal denied." };

function Cases({ user, can }: { user: string; can: Can }) {
  const { data, error, reload } = useAnswer<{ cases: Case[] }>(`/dashboard/members?id=${user}`);
  const { act, busy, running } = useAct(reload);
  const pending = !data && !error;
  const shown = useShown(pending);
  return (
    <div className="border-t pt-6">
      <h3>Earlier cases</h3>
      {pending || shown ? (
        <Skeleton show={shown} label="Loading cases…" className="mt-2">
          <div className="grid gap-3">
            {[0, 1].map((i) => (
              <div key={i} className="grid gap-2">
                <span className="block h-5 w-3/5 rounded-full bg-card" />
                <span className="block h-4 w-4/5 rounded-full bg-card" />
              </div>
            ))}
          </div>
        </Skeleton>
      ) : !data ? (
        <Problem compact className="mt-2" title="The cases didn’t load" text={error} onRetry={reload} />
      ) : !data.cases.length ? (
        <Empty compact className="mt-2" icon="check" title="No cases in the last year" text="Nothing was recorded against this member in the last year." />
      ) : (
        <>
          {error && <Status note={{ ok: false, text: error }} onRetry={reload} />}
          <Glide as="ul" className="mt-2 grid gap-3">
            {data.cases.map((c) => (
              <li key={c.id} className="min-w-0 wrap-anywhere">
                {happened(c)}{c.appeal && <>. <b className="font-bold">{appealed[c.appeal] ?? textOf(c.appeal, "Appeal updated.")}</b></>}
                {c.reason && <span className="block wrap-anywhere text-muted-foreground"><Mentions>{c.reason}</Mentions></span>}
                {can.decide && <span className="block"><Sure small disabled={busy} loading={running === `forget:${c.id}`} ask={c.appeal ? "Delete this case and its appeal?" : "Delete this case?"} onClick={() => act({ do: "forget", user, case: c.id }, `forget:${c.id}`)}>Delete<span className="sr-only"> case {c.id}</span></Sure></span>}
              </li>
            ))}
          </Glide>
        </>
      )}
    </div>
  );
}

/** The same choices as the bot's /ban. Used for a member, and for someone who isn't in the server. */
function Ban({ user, name, reason, busy, running, act }: { user: string; name: string; reason: string; busy: boolean; running?: string; act: (action: Action, key?: string) => void }) {
  const [length, setLength] = useState("0");
  const [wipe, setWipe] = useState("0");
  return (
    <>
      <div className="grid gap-5 @md:grid-cols-2">
        <Choice label="How long" value={length} options={banLengths} onChange={setLength} />
        <Choice label="Delete their messages" value={wipe} options={wipes} onChange={setWipe} />
      </div>
      <div><Sure disabled={busy || !user} loading={running === "ban"} ask={`Ban ${textOf(name, "this user")}?`} onClick={() => act({ do: "ban", user, reason, wipe: Number(wipe), ...(length !== "0" && { minutes: Number(length) }) }, "ban")}>Ban</Sure></div>
    </>
  );
}

type Step = "warn" | "timeout" | "untimeout" | "kick" | "ban" | "fire";
const steps: Record<Step, { label: string; about: string }> = {
  warn: { label: "Warn", about: "They get a message with the reason, and it counts as a case." },
  timeout: { label: "Time out", about: "They can read, but not write or talk for a while." },
  untimeout: { label: "End timeout", about: "They can write and talk again right away." },
  kick: { label: "Kick", about: "They leave the server, and can come back with an invite." },
  ban: { label: "Ban", about: "They leave the server, and can’t come back while the ban lasts." },
  fire: { label: "Remove from staff", about: "They lose their staff roles and stay in the server." },
};

/** First what to do, then only the questions that belong to it. */
function Moderate({ person, can, busy, running, act }: { person: Person; can: Can; busy: boolean; running?: string; act: (action: Action, key?: string) => void }) {
  const [step, setStep] = useState<Step>();
  const [reason, setReason] = useState("");
  const [length, setLength] = useState("60");
  const [again, setAgain] = useState(true);
  const user = person.id;
  const name = textOf(person.name, "this member");
  const allowed: Step[] = [
    ...(can.timeout ? ["warn", "timeout"] as const : []), ...(can.timeout && person.timeout ? ["untimeout"] as const : []),
    ...(can.kick ? ["kick"] as const : []), ...(can.ban ? ["ban"] as const : []), ...(can.fire && person.staff ? ["fire"] as const : []),
  ];
  if (!allowed.length) return null;
  return (
    <div className="grid gap-5 border-t pt-6">
      <h3>Moderate</h3>
      <div role="group" aria-label="What to do" className="flex flex-wrap gap-2">
        {allowed.map((s) => <button key={s} type="button" disabled={busy} aria-pressed={step === s} className={choiceVariants({ selected: step === s })} onClick={() => setStep(step === s ? undefined : s)}>{steps[s].label}</button>)}
      </div>
      {step && allowed.includes(step) && (
        <>
          <p className="text-muted-foreground">{steps[step].about}</p>
          <Reason value={reason} max={400} hint={step === "warn" ? "Needed. They can read it." : "Optional. They can read it."} onChange={setReason} />
          {step === "timeout" && <div className="max-w-xs"><Choice label="How long" value={length} options={lengths} onChange={setLength} /></div>}
          {step === "fire" && (
            <label className="relative flex min-h-11 w-fit cursor-pointer items-center gap-3">
              <input type="checkbox" checked={again} onChange={(e) => setAgain(e.target.checked)} className={cover} />
              <Tick />
              <span>They can apply again</span>
            </label>
          )}
          {step === "ban" ? <Ban user={user} name={name} reason={reason} busy={busy} running={running} act={act} />
          : step === "kick" ? <div><Sure disabled={busy} loading={running === "kick"} ask={`Kick ${name}?`} onClick={() => act({ do: "kick", user, reason }, "kick")}>Kick</Sure></div>
          : step === "fire" ? <div><Sure disabled={busy} loading={running === "fire"} ask={`Remove ${name} from staff?`} onClick={() => act({ do: "fire", user, again, reason }, "fire")}>Remove from staff</Sure></div>
          : <div><Button type="button" loading={running === step} disabled={busy || (step === "warn" && !reason.trim())} onClick={() => act({ do: step, user, reason, ...(step === "timeout" && { minutes: Number(length) }) }, step)}>{steps[step].label}</Button></div>}
        </>
      )}
    </div>
  );
}

function Member({ person, can, give, server, done }: { person: Person; can: Can; give: string[]; server: Server; done: () => void }) {
  const [turn, setTurn] = useState(0);
  const { act, busy, running } = useAct(() => { setTurn((n) => n + 1); done(); });
  const all = rolesOf(server);
  const user = person.id;
  const mine = all.filter((r) => person.roles.includes(r.value));
  const free = all.filter((r) => give.includes(r.value) && !person.roles.includes(r.value));
  const joined = dateOf(person.joined);
  const joinedText = joined ? joined.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "an unknown date";

  return (
    <>
      <DetailHead lead={<Avatar name={person.name} className="size-14 text-xl" />} title={textOf(person.name, "Unknown member")} tag={person.bot ? <Tag>Bot</Tag> : person.staff && <Tag>Staff</Tag>}>
        {person.shown && person.shown !== person.name && `Shown as ${person.shown}. `}Joined {joinedText}.{person.timeout && ` Timed out until ${when(person.timeout)}.`} User ID {textOf(user, "unknown")}.
      </DetailHead>
      <div className="border-t pt-6">
        <h3>Roles</h3>
        {mine.length ? (
          <ul className="mt-2 flex flex-wrap gap-2">
            {mine.map((r) => (
              <li key={r.value} className={`flex min-h-11 max-w-full items-center rounded-full bg-foreground pl-4 text-base text-background ${give.includes(r.value) ? "" : "pr-4"}`}>
                <span className="min-w-0 truncate" title={r.label}>{r.label}</span>
                {give.includes(r.value) && (
                  <button type="button" aria-label={`Take ${r.label} away`} disabled={busy} onClick={() => act({ do: "take", user, role: r.value }, `take:${r.value}`)} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full -outline-offset-6 focus-visible:outline-background">
                    {running === `take:${r.value}` ? <Ring className="size-4" /> : <Icon name="close" className="size-4" />}
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : <p>No roles.</p>}
        {free.length > 0 && (
          <div className="mt-3 max-w-sm">
            <Select aria-label="Give a role" value="" disabled={busy} options={free} onChange={(role) => act({ do: "give", user, role }, `give:${role}`)} placeholder="Give a role" />
          </div>
        )}
      </div>
      {/* The key empties the form after something was done. */}
      {!person.bot && <Moderate key={turn} person={person} can={can} busy={busy} running={running} act={act} />}
      {can.timeout && !person.bot && <Cases key={`cases-${turn}`} user={user} can={can} />}
    </>
  );
}

function Unban({ person, can, done }: { person: Banned; can: Can; done: () => void }) {
  const [reason, setReason] = useState("");
  const { act, busy, running } = useAct(done);
  return (
    <>
      <DetailHead lead={<Avatar name={person.name} className="size-14 text-xl" />} title={textOf(person.name, "Unknown user")} tag={<Tag>Banned</Tag>}>
        {person.until ? `Until ${when(person.until)}.` : "For good."} User ID {textOf(person.id, "unknown")}.
      </DetailHead>
      {person.reason && <p className="wrap-anywhere"><Mentions>{person.reason}</Mentions></p>}
      <Reason value={reason} max={400} hint="Optional. It is saved with the case." onChange={setReason} />
      <div><Sure disabled={busy} loading={running === "unban"} ask={`Unban ${textOf(person.name, "this user")}? They can come back with an invite.`} onClick={() => act({ do: "unban", user: person.id, reason }, "unban")}>Unban</Sure></div>
      {can.timeout && <Cases user={person.id} can={can} />}
    </>
  );
}

/** For someone who already left, or never came in. */
function BanById({ done }: { done: () => void }) {
  const [user, setUser] = useState("");
  const [reason, setReason] = useState("");
  const { act, busy, running } = useAct(() => { setUser(""); setReason(""); done(); });
  const id = useId();
  return (
    <>
      <DetailHead lead={<Icon name="blocked" className="size-10" />} title="Ban by user ID">For someone who isn’t in the server.</DetailHead>
      <div>
        <label htmlFor={id} className="font-bold">User ID</label>
        <p id={`${id}-hint`} className="text-base text-muted-foreground">In Discord, switch on Developer Mode, right-click the person and choose Copy User ID.</p>
        <input id={id} aria-describedby={`${id}-hint`} inputMode="numeric" autoComplete="off" maxLength={21} value={user} onChange={(e) => setUser(e.target.value.trim())} className={`${box} mt-2 min-h-14 rounded-full px-6`} />
      </div>
      <Reason value={reason} max={400} hint="Optional. They can read it when they appeal." onChange={setReason} />
      <Ban user={user} name={user} reason={reason} busy={busy} running={running} act={act} />
    </>
  );
}

const matches = ({ name, shown = "", id }: { name: string; shown?: string; id: string }, typed: string) => [name, shown, id].some((text) => textOf(text).toLowerCase().includes(typed));

const STEP = 50;
/** `open` is the ID of a member or of someone banned, or "ban" for the form that bans by ID. */
export function MembersPage({ server, open }: { server: Server; open?: string }) {
  const { data, error, reload, refreshing } = useAnswer<Members>("/dashboard/members");
  const pending = !data && !error;
  const shown = useShown(pending);
  if (pending || shown) return <RowsSkeleton show={shown} rows={5} label="Loading members…" />;
  if (!data) return <Problem title="The members didn’t load" text={error} onRetry={reload} reference />;
  return <People data={data} server={server} open={open} problem={error} refreshing={refreshing} reload={reload} />;
}

function People({ data: { members, can, give }, server, open, problem, refreshing, reload }: { data: Members; server: Server; open?: string; problem?: React.ReactNode; refreshing?: boolean; reload: () => void }) {
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"Everyone" | "Staff" | "Banned">("Everyone");
  const [length, setLength] = useState(STEP);
  // A new number asks for the banned people again.
  const [turn, setTurn] = useState(0);
  const staff = members.filter((m) => m.staff);
  const typed = search.trim().toLowerCase();
  const found = (view === "Staff" ? staff : members).filter((m) => matches(m, typed));
  const roleNames = new Map((server.roles ?? []).map((r) => [r.id, r.name]));
  const person = members.find((m) => m.id === open);
  return (
      <Desk
        open={open} back="#members" name="Members"
        start={{ icon: "people", title: "Choose someone", text: "You see their roles and earlier cases here, and can moderate them if your roles allow it." }}
        list={
          <section aria-busy={refreshing || undefined}>
            <div className="mb-6 grid gap-3">
              <div className="relative">
                <Icon name="search" className="pointer-events-none absolute inset-y-0 left-5 my-auto size-5 text-muted-foreground" />
                <input type="search" aria-label="Search members" placeholder="Name or user ID" autoComplete="off" value={search} onChange={(e) => { setSearch(e.target.value); setLength(STEP); }} className={`${box} min-h-12 rounded-full py-2 pr-5 pl-13 placeholder:text-muted-foreground`} />
              </div>
              <div role="group" aria-label="Who to show" className="flex flex-wrap gap-2">
                {(["Everyone", "Staff", ...(can.ban ? ["Banned"] : [])] as (typeof view)[]).map((label) => (
                  <button key={label} type="button" aria-pressed={view === label} className={choiceVariants({ selected: view === label })} onClick={() => { setView(label); setLength(STEP); }}>{label}</button>
                ))}
              </div>
            </div>
            {problem && <div className="mb-4 px-3"><Status note={{ ok: false, text: problem }} onRetry={reload} /></div>}
            {view === "Banned" ? <BannedList key={turn} typed={typed} query={search.trim()} open={open} onClear={() => setSearch("")} /> : found.length ? (
              <Glide as="ul" of={`${view} ${length} ${typed}`} className={`transition-opacity ${refreshing ? "opacity-60" : ""}`}>
                {found.slice(0, length).map((m) => (
                  <Row key={m.id} id={m.id} href={`#members=${m.id}`} here={m === person} lead={<Avatar name={m.name} />} title={textOf(m.name, "Unknown member")} side={m.bot ? "Bot" : m.staff ? "Staff" : undefined}
                    about={m.roles.map((r) => roleNames.get(r)).filter(Boolean).join(", ") || "No roles"} />
                ))}
              </Glide>
            ) : typed ? (
              <Empty icon="search" title="Nobody found" text={<>No member matches “{search.trim()}”{view === "Staff" ? " in the staff list" : ""}. Check the spelling, or try a different view.</>} action={<Button variant="outline" onClick={() => setSearch("")}>Clear the search</Button>} />
            ) : view === "Staff" ? (
              <Empty icon="roles" title="No staff yet" text="Choose which roles count as staff under Access in the settings. Everyone with one of those roles shows here." />
            ) : (
              <Empty icon="people" title="No members to show" text="The server has no members yet, or the bot can’t see them. Check that the bot is in the server and has the Server Members Intent." action={<Button variant="outline" onClick={reload}>Check again</Button>} />
            )}
            {view !== "Banned" && found.length > length && (
              <div className="mt-6 flex flex-wrap items-center gap-4 px-3">
                <Button variant="outline" disabled={refreshing} onClick={() => setLength(length + STEP)}>Show more</Button>
                <p className="text-base text-muted-foreground">Showing {length} of {found.length}.</p>
              </div>
            )}
          </section>
        }
      >
        {open === "ban" && can.ban ? <BanById done={() => { setTurn((n) => n + 1); reload(); }} />
        : person ? <Member person={person} can={can} give={give} server={server} done={reload} />
        : open && can.ban ? <Gone id={open} can={can} done={() => setTurn((n) => n + 1)} /> : undefined}
      </Desk>
  );
}

/** An address of someone who isn't a member may be of someone banned. */
function Gone({ id, can, done }: { id: string; can: Can; done: () => void }) {
  const { data, error, reload } = useAnswer<Bans>("/dashboard/members?banned");
  const shown = useShown(!data && !error);
  const person = data?.bans.find((b) => b.id === id);
  if (person) return <Unban person={person} can={can} done={() => { reload(); done(); }} />;
  if (data) return <Empty compact icon="search" title="They aren’t here" text="This person is not in the server, and not banned." />;
  return error ? <Problem compact title="This person didn’t load" text={error} onRetry={reload} /> : <RowsSkeleton show={shown} rows={2} label="Looking for this person…" />;
}

function BannedList({ typed, query, open, onClear }: { typed: string; query: string; open?: string; onClear: () => void }) {
  const { data, error, reload } = useAnswer<Bans>("/dashboard/members?banned");
  const pending = !data && !error;
  const shown = useShown(pending);
  if (pending || shown) return <RowsSkeleton show={shown} rows={3} label="Loading banned members…" />;
  if (!data) return <Problem title="The banned members didn’t load" text={error} onRetry={reload} reference />;
  const found = data.bans.filter((b) => matches(b, typed));
  return (
    <>
      {error && <Status note={{ ok: false, text: error }} onRetry={reload} />}
      <ul className="mb-2 border-b pb-2"><Row id="ban" href="#members=ban" here={open === "ban"} lead={<span className="grid size-10 shrink-0 place-items-center"><Icon name="blocked" className="size-6" /></span>} title="Ban by user ID" about="For someone who isn’t in the server" /></ul>
      {found.length ? (
        <Glide as="ul" of={typed}>{found.map((b) => <Row key={b.id} id={b.id} href={`#members=${b.id}`} here={b.id === open} lead={<Avatar name={b.name} />} title={textOf(b.name, "Unknown user")} about={b.until ? `Until ${when(b.until)}` : "For good"} />)}</Glide>
      ) : typed ? (
        <Empty icon="search" title="Nobody found" text={<>No banned member matches “{query}”. Check the spelling, or search by user ID.</>} action={<Button variant="outline" onClick={onClear}>Clear the search</Button>} />
      ) : (
        <Empty icon="check" title="Nobody is banned" text="When someone is banned in the server, they show here so you can unban them." />
      )}
    </>
  );
}
