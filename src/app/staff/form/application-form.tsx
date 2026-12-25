"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import { Lines } from "@/components/lines";
import { SubmitNote } from "@/components/privacy-note";
import { Seen } from "@/components/seen";
import { StaffPage } from "@/components/staff-page";
import { Button, buttonVariants } from "@/components/ui/button";
import { agreements, canApply, maxAnswer, questions, terms, type Question } from "@/lib/application";
import { roles } from "@/lib/roles";
import { site } from "@/lib/site";

type Draft = Record<string, string>;

// worker/index.js answers with one of these when it can't take the application.
const problems: Record<string, React.ReactNode> = {
  signin: <>Your sign-in has ended. <a href="/login" className="underline underline-offset-4">Sign in again</a>, your answers stay here.</>,
  join: <>You’re not in our Discord server. <a href={site.discord} target="_blank" rel="noreferrer" className="underline underline-offset-4">Join it</a>, then send again.</>,
  answers: "Some answers are missing or not valid. Check the form and send it again.",
  busy: "That was too many tries in a short time. Your answers are still here, so wait a minute and try again.",
  failed: "We couldn’t send your application. Your answers are still here, so wait a moment and try again.",
};

const box = "w-full rounded-3xl border-2 border-foreground bg-transparent px-5 py-4 text-lg md:text-xl";

/** One question: the words on the left, the answer on the right. */
const Row = ({ id, ask, hint, optional, group, children }: Pick<Question, "id" | "ask" | "hint" | "optional"> & { group?: boolean; children: React.ReactNode }) => (
  <Seen className="rule grid gap-6 py-8 lg:grid-cols-2 lg:gap-20 lg:py-12" {...(group && { role: "radiogroup", "aria-labelledby": `${id}-ask` })}>
    <div className="fade-up max-w-[34ch]">
      {group ? <p id={`${id}-ask`} className="text-2xl leading-tight font-bold md:text-3xl">{ask}</p> : <label htmlFor={id} className="block text-2xl leading-tight font-bold md:text-3xl">{ask}</label>}
      {(hint || optional) && <p id={`${id}-hint`} className="mt-2 text-lg text-muted-foreground">{[hint, optional && "You can skip this one."].filter(Boolean).join(" ")}</p>}
    </div>
    <div className="fade-up min-w-0 [--i:1]">{children}</div>
  </Seen>
);

// The real input covers its label, so keyboards, screen readers and the browser's own messages work.
const cover = "peer absolute inset-0 z-1 size-full cursor-pointer opacity-0";
const ring = "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-foreground";

const Pills = ({ id, options, picked }: { id: string; options: string[]; picked?: string }) => (
  <div className="flex flex-wrap gap-3">
    {options.map((o) => (
      <label key={o} className="relative">
        <input type="radio" name={id} value={o} required defaultChecked={picked === o} className={cover} />
        <span className={`${buttonVariants({ variant: "outline", size: "lg" })} min-w-20 peer-checked:bg-size-[100%_100%] peer-checked:text-background peer-hover:scale-103 ${ring}`}>{o}</span>
      </label>
    ))}
  </div>
);

const RolePicker = ({ picked }: { picked?: string }) => (
  <Seen role="radiogroup" aria-labelledby="role-title" className="border-b-2 border-foreground">
    {roles.map((r) => (
      <label key={r.name} className="rule group relative flex cursor-pointer items-center gap-5 py-5 md:gap-8 md:py-7">
        <input type="radio" name="role" value={r.name} required defaultChecked={picked === r.name} className={cover} />
        <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-full border-2 border-foreground md:size-8 ${ring}`}>
          <span className="size-3.5 scale-0 rounded-full bg-foreground transition-transform duration-300 ease-glide group-has-checked:scale-100 md:size-4" />
        </span>
        <span className="transition-transform duration-700 ease-glide group-hover:translate-x-2 group-has-checked:translate-x-2">
          <span className="block text-3xl leading-none font-extrabold tracking-tight md:text-5xl">{r.name}</span>
          <span className="mt-2 block text-lg md:text-xl">{r.about}</span>
        </span>
      </label>
    ))}
  </Seen>
);

const Part = ({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) => (
  <section className="pb-16 md:pb-28">
    <Seen><h2 id={id} className="mb-8 text-title leading-[0.9] font-extrabold tracking-[-0.01em] md:mb-12"><Lines>{[title]}</Lines></h2></Seen>
    {children}
  </section>
);

function Form({ name }: { name: string }) {
  const router = useRouter();
  const key = `application:${name}`;
  const [draft] = useState<Draft>(() => JSON.parse(sessionStorage.getItem(key) ?? "{}"));
  const [tooYoung, setTooYoung] = useState(draft.age === "No");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string>();

  // Opening the rules can make a phone drop this tab, so the answers are kept until they are sent.
  const save = (e: React.FormEvent<HTMLFormElement>) => {
    const answers = Object.fromEntries(new FormData(e.currentTarget)) as Draft;
    sessionStorage.setItem(key, JSON.stringify(answers));
    setTooYoung(answers.age === "No");
  };

  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSending(true);
    setProblem(undefined);
    const error = await fetch("/submit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
    }).then(async (res) => (res.ok ? undefined : ((await res.json()) as { error: string }).error)).catch(() => "failed");
    if (error && error !== "applied") {
      setProblem(Object.hasOwn(problems, error) ? error : "failed");
      return setSending(false);
    }
    sessionStorage.removeItem(key);
    router.replace(error ? "/staff" : "/done");
  };

  const [age, zone, hours] = questions.you;
  return (
    <form id="questions" onSubmit={send} onChange={save} className="shell scroll-mt-10 pt-12">
      <Part title="About you">
        <Row {...age} group>
          <Pills id="age" options={age.options} picked={draft.age} />
          <p role="status" className="mt-5 text-lg font-semibold empty:hidden">{tooYoung && "Sorry, you must be old enough to use Discord to join the staff team."}</p>
        </Row>
        <Row {...zone}>
          <span className="relative block">
            <select id="zone" name="zone" required defaultValue={draft.zone ?? ""} aria-describedby="zone-hint" className={`${box} cursor-pointer appearance-none truncate rounded-full pr-14 font-semibold`}>
              <option value="" disabled>Choose your time zone</option>
              {zone.options.map((o) => <option key={o}>{o}</option>)}
            </select>
            <Icon name="arrow" className="pointer-events-none absolute top-1/2 right-5 size-6 -translate-y-1/2 rotate-90" />
          </span>
        </Row>
        <Row {...hours} group><Pills id="hours" options={hours.options} picked={draft.hours} /></Row>
      </Part>

      <Part title="Your role" id="role-title"><RolePicker picked={draft.role} /></Part>

      <Part title="Your experience">
        {(questions.experience as Question[]).map((q) => (
          <Row key={q.id} {...q}>
            <textarea id={q.id} name={q.id} required={!q.optional} maxLength={maxAnswer} defaultValue={draft[q.id]} aria-describedby={q.hint || q.optional ? `${q.id}-hint` : undefined}
              className={`${box} block field-sizing-content max-h-[60svh] min-h-36 resize-none leading-snug`} />
          </Row>
        ))}
      </Part>

      <Part title="Last check">
        <Seen className="rule grid gap-8 pt-8 lg:grid-cols-2 lg:gap-20 lg:pt-12">
          <div className="fade-up">
            <h3 className="text-2xl font-bold md:text-3xl">Staff terms and conditions</h3>
            <ol className="mt-4 max-w-[62ch] list-decimal space-y-2 pl-6 text-lg">{terms.map((t) => <li key={t}>{t}</li>)}</ol>
          </div>
          <div className="fade-up flex flex-col items-start gap-6 [--i:1]">
            {agreements.map(({ id, text }) => (
              <div key={id}>
                <label className="relative flex cursor-pointer items-start gap-4 text-xl font-semibold">
                  <input type="checkbox" name={id} value="yes" required defaultChecked={Boolean(draft[id])} className={cover} />
                  <span aria-hidden className={`grid size-8 shrink-0 place-items-center rounded-lg border-2 border-foreground *:scale-0 *:transition-transform *:duration-500 *:ease-glide peer-checked:bg-foreground peer-checked:text-background peer-checked:*:scale-100 ${ring}`}><Icon name="check" /></span>
                  <span className="pt-0.5">{text}</span>
                </label>
                {id === "rules" && <a href={site.rules} target="_blank" rel="noreferrer" className="ml-12 inline-flex min-h-11 items-center gap-2 underline underline-offset-4"><Icon name="discord" />Read the server rules</a>}
              </div>
            ))}
            <SubmitNote />
            <Button type="submit" size="lg" disabled={sending || tooYoung} className="mt-4"><Icon name="apply" />{sending ? "Sending…" : "Send application"}</Button>
            <p role="alert" className="max-w-[44ch] text-lg font-semibold empty:hidden">{problem && problems[problem]}</p>
          </div>
        </Seen>
      </Part>
    </form>
  );
}

/** The application form. Only for people who are signed in and can apply: the start page explains the rest. */
export function ApplicationForm() {
  const [name, setName] = useState<string>();

  useEffect(() => {
    const stop = new AbortController();
    fetch("/staff/me", { signal: AbortSignal.any([stop.signal, AbortSignal.timeout(8000)]) })
      .then((res) => res.json() as Promise<{ name: string | null; application: { decision: string | null } | null }>)
      .then((me) => (me.name && canApply(me.application) ? setName(me.name) : location.replace("/staff")))
      .catch(() => stop.signal.aborted || location.replace("/staff"));
    return () => stop.abort();
  }, []);

  return (
    <div data-wait={name ? undefined : ""} aria-busy={!name}>
      <StaffPage
        title={["Your", "turn"]}
        icon="apply"
        text={<><p>{name ? `You’re applying as ${name}.` : "One moment."} It takes about 5 minutes.</p><p>Never share passwords, login codes or your home address here.</p></>}
        actions={<a href="#questions" className={buttonVariants({ size: "lg" })}>Start<Icon name="arrow" className="size-[1.1em] rotate-90" /></a>}
      >
        {name && <Form name={name} />}
      </StaffPage>
    </div>
  );
}
