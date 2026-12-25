"use client";

import { Accordion } from "@base-ui/react/accordion";
import { useId, useState } from "react";
import { Icon } from "@/components/icon";
import { Star } from "@/components/logo";
import { Mentions } from "@/components/mentions";
import { Button } from "@/components/ui/button";
import { box, cover, Tick } from "@/components/ui/field";
import type { ShownCase } from "@/lib/appeals";
import { MentionField } from "@/components/ui/mention-field";
import type { Action, Answers, Application, Applications, Can, Case, Dashboard, Members, Person } from "@/lib/dashboard";
import { Numbers, post, Status, useAnswer, Waiting, when, type Note } from "./ask";
import { rolesOf, Select } from "./setting";

type Server = Dashboard["server"];

/** Sends one action at a time and says how it went. */
export function useAct(done: (text: string) => void) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<Note>();
  const act = async (action: Action) => {
    setBusy(true);
    setNote(undefined);
    const answer = await post<{ ok: true; text: string }>("/dashboard/act", action);
    setNote("error" in answer ? { ok: false, text: answer.error } : { ok: true, text: answer.text });
    setBusy(false);
    if (!("error" in answer)) done(answer.text);
  };
  return { act, busy, note };
}

/** A button for something that can't simply be undone: it asks once more. */
export function Sure({ children, ask, disabled, onClick }: { children: string; ask: string; disabled: boolean; onClick: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <Button type="button" variant="outline" disabled={disabled} onClick={() => setAsking(true)}>{children}</Button>;
  return (
    <span role="group" aria-label={ask} className="flex flex-wrap items-center gap-3 rounded-panel bg-card px-4 py-2">
      <span>{ask}</span>
      <Button type="button" autoFocus disabled={disabled} onClick={() => { setAsking(false); onClick(); }}>Yes</Button>
      <button type="button" onClick={() => setAsking(false)} className="text-link cursor-pointer">Cancel</button>
    </span>
  );
}

export const Item = ({ value, title, about, side, children }: { value: string; title: React.ReactNode; about: string; side?: string; children: React.ReactNode }) => (
  <Accordion.Item value={value} className="border-t">
    <Accordion.Header render={<h2 />}>
      <Accordion.Trigger className="group flex w-full cursor-pointer items-center gap-4 py-4 text-left">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-item">{title}</span>
          <span className="block text-base font-normal tracking-normal text-muted-foreground">{about}</span>
        </span>
        {side && <span className="shrink-0 text-base font-normal tracking-normal">{side}</span>}
        <Star className="size-6 shrink-0 transition-[rotate,scale] duration-350 ease-glide group-aria-expanded:scale-140 group-aria-expanded:rotate-90" />
      </Accordion.Trigger>
    </Accordion.Header>
    <Accordion.Panel className="h-(--accordion-panel-height) overflow-hidden transition-[height] duration-350 ease-glide data-ending-style:h-0 data-starting-style:h-0">
      {/* Room for the outlines, which the closing panel would cut off. */}
      <div className="grid gap-6 px-2 pt-2 pb-8">{children}</div>
    </Accordion.Panel>
  </Accordion.Item>
);

export const Reason = ({ title = "Reason", value, hint, max, onChange }: { title?: string; value: string; hint: string; max: number; onChange: (value: string) => void }) => {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="font-bold">{title}</label>
      <p id={`${id}-hint`} className="text-base text-muted-foreground">{hint}</p>
      <MentionField id={id} aria-describedby={`${id}-hint`} maxLength={max} value={value} onChange={(e) => onChange(e.target.value)} className="mt-2 max-h-[40svh]" />
    </div>
  );
};

const RoleSelect = ({ label, options, value, onChange }: { label: string; options: { value: string; label: string }[]; value: string; onChange: (value: string) => void }) => {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-2 block font-bold">{label}</label>
      <Select id={id} value={value} options={options} onChange={onChange} placeholder="Choose a role" />
    </div>
  );
};

/* ---- Applications ---- */

const decisions: Record<string, string> = { approved: "Approved", denied: "Denied", blacklisted: "Denied for good", fired: "Left the team", fired_blocked: "Removed for good" };

function Decide({ application, can, give, server, done }: { application: Application; can: Can; give: string[]; server: Server; done: () => void }) {
  const [role, setRole] = useState("");
  const [reason, setReason] = useState("");
  const { act, busy, note } = useAct(done);
  if (application.decision) return <Status note={note} />;
  if (!can.decide) return <p className="text-muted-foreground">You need the Manage Server permission in Discord to decide.</p>;
  const more = { application: application.id, reason };
  return (
    <div className="grid gap-5 border-t pt-6">
      {can.approve && <RoleSelect label="Role when approved" options={rolesOf(server).filter((r) => give.includes(r.value))} value={role} onChange={setRole} />}
      <Reason value={reason} max={1000} hint="Optional. The applicant reads it in the message from the bot." onChange={setReason} />
      <div className="flex flex-wrap items-center gap-3">
        {can.approve && <Button type="button" disabled={busy || !role} onClick={() => act({ do: "approve", role, ...more })}>Approve</Button>}
        <Button type="button" variant="outline" disabled={busy} onClick={() => act({ do: "deny", again: true, ...more })}>Deny</Button>
        <Sure disabled={busy} ask="They can never apply again?" onClick={() => act({ do: "deny", again: false, ...more })}>Deny for good</Sure>
      </div>
      <Status note={note} />
    </div>
  );
}

/** Works for every application, also after a decision. */
function Remove({ application: { id, name, decision }, done }: { application: Application; done: (text: string) => void }) {
  const { act, busy, note } = useAct(done);
  return (
    <div className="grid gap-3 border-t pt-6">
      <p className="text-base text-muted-foreground">Removing deletes the application and its answers. {name} can then apply again{decision === "approved" && ", and loses the staff role from this application"}.</p>
      <div><Sure disabled={busy} ask="Remove it? This can’t be undone." onClick={() => act({ do: "remove", application: id })}>Remove application</Sure></div>
      <Status note={note} />
    </div>
  );
}

function AnswerList({ id }: { id: string }) {
  const { data, error } = useAnswer<Answers>(`/dashboard/applications?id=${encodeURIComponent(id)}`);
  if (!data) return <Waiting error={error} />;
  if (!data.answers) return <p>The answers aren’t in the staff channel anymore, or the bot can’t read that channel.</p>;
  return (
    <dl className="grid gap-4">
      {data.answers.map(({ name, value }) => (
        <div key={name} className="grid gap-x-16 md:grid-cols-[14rem_1fr]">
          <dt className="font-bold">{name}</dt>
          <dd className="wrap-anywhere whitespace-pre-wrap"><Mentions>{value}</Mentions></dd>
        </div>
      ))}
    </dl>
  );
}

export function ApplicationsPage({ server }: { server: Server }) {
  const [page, setPage] = useState(0);
  const [last, setLast] = useState<{ id: string; text: string }>();
  const { data, error, reload } = useAnswer<Applications>(`/dashboard/applications?page=${page}`);
  if (!data) return <Waiting error={error} />;
  const { applications, more, can, give } = data;
  // A removed application is gone from the list, and its message with it.
  const removed = <Status note={last && !applications.some((a) => a.id === last.id) ? { ok: true, text: last.text } : undefined} />;
  if (!applications.length && !page) return <div className="grid gap-6">{removed}<p>There are no applications.</p></div>;
  return (
    <section className="grid grid-cols-1 gap-6">
      {error && <Status note={{ ok: false, text: error }} />}
      {removed}
      <Accordion.Root multiple className="border-b">
        {applications.map((a) => (
          <Item key={a.id} value={a.id} title={a.name} about={`Applied ${when(a.at)}`} side={a.decision ? decisions[a.decision] ?? a.decision : "Open"}>
            {a.decision && <p>{decisions[a.decision] ?? a.decision}{a.role && ` as ${a.role}`}{a.by && ` by ${a.by}`}.</p>}
            <AnswerList id={a.id} />
            <Decide application={a} can={can} give={give} server={server} done={reload} />
            {can.decide && <Remove application={a} done={(text) => { setLast({ id: a.id, text }); reload(); }} />}
          </Item>
        ))}
      </Accordion.Root>
      {(page > 0 || more) && (
        <div className="flex gap-3">
          <Button variant="outline" disabled={!page} onClick={() => setPage(page - 1)}>Newer</Button>
          <Button variant="outline" disabled={!more} onClick={() => setPage(page + 1)}>Older</Button>
        </div>
      )}
    </section>
  );
}

/* ---- Members ---- */

const kinds: Record<string, string> = { warn: "Warned", timeout: "Timed out", untimeout: "Timeout ended", kick: "Kicked", ban: "Banned", unban: "Unbanned" };
const lengths = [[10, "10 minutes"], [60, "1 hour"], [1440, "1 day"], [10080, "7 days"], [40320, "28 days"]].map(([value, label]) => ({ value: String(value), label: String(label) }));

/** What was done to someone, by whom and when. */
export const happened = (c: ShownCase) => `${kinds[c.kind] ?? c.kind} by ${c.by ?? "someone Discord no longer knows"}${c.at ? `, ${when(c.at)}` : ""}${c.until ? `, until ${when(c.until)}` : ""}`;
const appealed = { open: "Appeal open.", accepted: "Taken back after an appeal.", denied: "Appeal denied." };

function Cases({ user }: { user: string }) {
  const { data, error } = useAnswer<{ cases: Case[] }>(`/dashboard/members?id=${user}`);
  return (
    <div className="border-t pt-6">
      <h3>Moderation</h3>
      {!data ? <Waiting error={error} /> : !data.cases.length ? <p>No cases in the last year.</p> : (
        <ul className="mt-2 grid gap-3">
          {data.cases.map((c) => (
            <li key={c.id}>
              {happened(c)}{c.appeal && <>. <b className="font-bold">{appealed[c.appeal]}</b></>}
              {c.reason && <span className="block wrap-anywhere text-muted-foreground"><Mentions>{c.reason}</Mentions></span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Member({ person, can, give, server, done }: { person: Person; can: Can; give: string[]; server: Server; done: (text: string) => void }) {
  const [reason, setReason] = useState("");
  const [length, setLength] = useState("60");
  const [again, setAgain] = useState(true);
  const [turn, setTurn] = useState(0);
  const { act, busy, note } = useAct((text) => { setReason(""); setTurn((n) => n + 1); done(text); });
  const lengthId = useId();
  const all = rolesOf(server);
  const user = person.id;
  const mine = all.filter((r) => person.roles.includes(r.value));
  const free = all.filter((r) => give.includes(r.value) && !person.roles.includes(r.value));

  return (
    <>
      <p className="text-muted-foreground">Joined {new Date(person.joined).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}{person.timeout && `. Timed out until ${when(person.timeout)}`}. User ID {user}.</p>
      <div>
        <h3>Roles</h3>
        {mine.length ? (
          <ul className="mt-2 flex flex-wrap gap-2">
            {mine.map((r) => (
              <li key={r.value} className={`flex min-h-11 max-w-full items-center rounded-full bg-foreground pl-4 text-base text-background ${give.includes(r.value) ? "" : "pr-4"}`}>
                <span className="truncate">{r.label}</span>
                {give.includes(r.value) && <button type="button" aria-label={`Take ${r.label} away`} disabled={busy} onClick={() => act({ do: "take", user, role: r.value })} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full -outline-offset-6 focus-visible:outline-background"><Icon name="close" className="size-4" /></button>}
              </li>
            ))}
          </ul>
        ) : <p>No roles.</p>}
        {free.length > 0 && (
          <div className="mt-3 max-w-sm">
            <Select aria-label="Give a role" value="" disabled={busy} options={free} onChange={(role) => act({ do: "give", user, role })} placeholder="Give a role" />
          </div>
        )}
      </div>
      {!person.bot && (can.timeout || can.kick || can.ban || can.fire) && (
        <div className="grid gap-5 border-t pt-6">
          <Reason value={reason} max={400} hint="The member can read this. A warning needs one." onChange={setReason} />
          {can.timeout && (
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-52">
                <label htmlFor={lengthId} className="mb-2 block font-bold">Timeout</label>
                <Select id={lengthId} value={length} options={lengths} onChange={setLength} />
              </div>
              <Button type="button" variant="outline" disabled={busy} className="min-h-14" onClick={() => act({ do: "timeout", user, minutes: Number(length), reason })}>Time out</Button>
              {person.timeout && <Button type="button" variant="outline" disabled={busy} className="min-h-14" onClick={() => act({ do: "untimeout", user, reason })}>End timeout</Button>}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3">
            {can.timeout && <Button type="button" variant="outline" disabled={busy || !reason.trim()} onClick={() => act({ do: "warn", user, reason })}>Warn</Button>}
            {can.kick && <Sure disabled={busy} ask={`Kick ${person.name}?`} onClick={() => act({ do: "kick", user, reason })}>Kick</Sure>}
            {can.ban && <Sure disabled={busy} ask={`Ban ${person.name}?`} onClick={() => act({ do: "ban", user, reason })}>Ban</Sure>}
          </div>
          {can.fire && person.staff && (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Sure disabled={busy} ask={`Remove ${person.name} from staff?`} onClick={() => act({ do: "fire", user, again, reason })}>Remove from staff</Sure>
              <label className="relative flex min-h-11 cursor-pointer items-center gap-3">
                <input type="checkbox" checked={again} onChange={(e) => setAgain(e.target.checked)} className={cover} />
                <Tick />
                <span>They can apply again</span>
              </label>
            </div>
          )}
        </div>
      )}
      <Status note={note} />
      {can.timeout && !person.bot && <Cases key={turn} user={user} />}
    </>
  );
}

const STEP = 50;
export function MembersPage({ server }: { server: Server }) {
  const { data, error, reload } = useAnswer<Members>("/dashboard/members");
  const [search, setSearch] = useState("");
  const [only, setOnly] = useState(false);
  const [length, setLength] = useState(STEP);
  const [last, setLast] = useState<{ user: string; text: string }>();
  if (!data) return <Waiting error={error} />;
  const { members, can, give } = data;
  const people = members.filter((m) => !m.bot);
  const staff = members.filter((m) => m.staff);
  const typed = search.trim().toLowerCase();
  const found = (only ? staff : members).filter((m) => [m.name, m.shown ?? "", m.id].some((text) => text.toLowerCase().includes(typed)));
  const roleNames = new Map(server.roles.map((r) => [r.id, r.name]));

  return (
    <section className="grid grid-cols-1 gap-8">
      <Numbers of={[["Members", people.length], ["Staff", staff.length], ["Bots", members.length - people.length]]} />
      {error && <Status note={{ ok: false, text: error }} />}
      {/* Someone who was kicked or banned is gone from the list, and the message with them. */}
      <Status note={last && !members.some((m) => m.id === last.user) ? { ok: true, text: last.text } : undefined} />
      <div className="flex flex-wrap items-end gap-4">
        <div className="relative min-w-60 flex-1">
          <Icon name="search" className="pointer-events-none absolute inset-y-0 left-5 my-auto size-6 text-muted-foreground" />
          <input type="search" aria-label="Search members" placeholder="Search" autoComplete="off" value={search} onChange={(e) => { setSearch(e.target.value); setLength(STEP); }} className={`${box} min-h-14 rounded-full pr-6 pl-14 placeholder:text-muted-foreground`} />
        </div>
        <div role="group" aria-label="Who to show" className="flex gap-2">
          {[["Everyone", false], ["Staff", true]].map(([label, value]) => (
            <Button key={String(label)} variant={only === value ? "default" : "outline"} aria-pressed={only === value} className="min-h-14 px-6" onClick={() => { setOnly(!!value); setLength(STEP); }}>{label}</Button>
          ))}
        </div>
      </div>
      {found.length ? (
        <Accordion.Root multiple className="border-b">
          {found.slice(0, length).map((m) => (
            <Item key={m.id} value={m.id} title={m.name} side={m.bot ? "Bot" : m.staff ? "Staff" : undefined}
              about={[m.shown !== m.name && m.shown, m.roles.map((r) => roleNames.get(r)).filter(Boolean).join(", ") || "No roles"].filter(Boolean).join(" · ")}>
              <Member person={m} can={can} give={give} server={server} done={(text) => { setLast({ user: m.id, text }); reload(); }} />
            </Item>
          ))}
        </Accordion.Root>
      ) : <p className="flex items-center gap-2"><Icon name="missing" />{only && !typed ? "No staff yet. Choose the staff roles under Access." : "Nobody found."}</p>}
      {found.length > length && <div><Button variant="outline" onClick={() => setLength(length + STEP)}>Show more</Button></div>}
    </section>
  );
}
