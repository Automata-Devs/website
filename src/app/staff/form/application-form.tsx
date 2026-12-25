"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import { Opening } from "@/components/opening";
import { SubmitNote } from "@/components/privacy-note";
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
  closed: "We’re not taking applications for this role right now. Your answers are still here, so you can choose another role or try again later.",
  busy: "That was too many tries in a short time. Your answers are still here, so wait a minute and try again.",
  failed: "We couldn’t send your application. Your answers are still here, so wait a moment and try again.",
};

const box = "w-full rounded-panel border-2 border-foreground bg-transparent px-4 py-3";

/** Shown under a question that still needs an answer. */
const Missing = ({ id, show, children }: { id: string; show: boolean; children: React.ReactNode }) => (
  <p id={`${id}-missing`} className="mt-3 flex items-center gap-2 font-bold empty:hidden">{show && <><Icon name="error" />{children}</>}</p>
);

/** One question: the words on the left, the answer on the right. */
const Row = ({ id, ask, hint, optional, group, children }: Pick<Question, "id" | "ask" | "hint" | "optional"> & { group?: boolean; children: React.ReactNode }) => (
  <div className="grid gap-x-16 gap-y-4 border-t py-8 md:grid-cols-2" {...(group && { role: "radiogroup", "aria-labelledby": `${id}-ask`, "aria-describedby": `${id}-missing` })}>
    <div className="max-w-[34ch]">
      {group ? <p id={`${id}-ask`} className="text-item font-bold">{ask}</p> : <label htmlFor={id} className="block text-item font-bold">{ask}</label>}
      {(hint || optional) && <p id={`${id}-hint`} className="mt-1 text-muted-foreground">{[hint, optional && "You can skip this one."].filter(Boolean).join(" ")}</p>}
    </div>
    <div className="min-w-0">{children}</div>
  </div>
);

// The real input covers its label, so keyboards and screen readers work as usual.
const cover = "peer absolute inset-0 z-1 size-full cursor-pointer opacity-0";
const ring = "peer-focus-visible:outline-3 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-foreground";

const Pills = ({ id, options, picked }: { id: string; options: string[]; picked?: string }) => (
  <div className="flex flex-wrap gap-3">
    {options.map((o) => (
      <label key={o} className="relative">
        <input type="radio" name={id} value={o} required defaultChecked={picked === o} className={cover} />
        <span className={`${buttonVariants({ variant: "outline" })} min-w-16 peer-checked:bg-size-[100%_100%] peer-checked:text-background ${ring}`}>{o}</span>
      </label>
    ))}
  </div>
);

const RolePicker = ({ picked }: { picked?: string }) => (
  <div role="radiogroup" aria-labelledby="role-title" aria-describedby="role-missing">
    {roles.map((r) => (
      <label key={r.name} className="relative flex cursor-pointer items-center gap-5 border-t py-5">
        <input type="radio" name="role" value={r.name} required defaultChecked={picked === r.name} className={cover} />
        <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-full border-2 border-foreground ${ring}`}>
          <span className="size-3.5 scale-0 rounded-full bg-foreground transition-[scale] duration-200 ease-glide in-[label:has(:checked)]:scale-100" />
        </span>
        <span>
          <span className="block text-item font-bold">{r.name}</span>
          <span className="block">{r.about}</span>
        </span>
      </label>
    ))}
  </div>
);

const Part = ({ id, title, number, children }: { id?: string; title: string; number: number; children: React.ReactNode }) => (
  <section>
    <div className="mb-6 flex items-baseline justify-between gap-4 md:mb-8">
      <h2 id={id} className="text-section">{title}</h2>
      <p className="shrink-0 text-muted-foreground">Part {number} of 4</p>
    </div>
    <div className="border-b">{children}</div>
  </section>
);

const unanswered = (form: HTMLFormElement) => [...form.querySelectorAll<HTMLInputElement>("input:invalid, select:invalid, textarea:invalid")];

function Form({ name }: { name: string }) {
  const router = useRouter();
  const key = `application:${name}`;
  const [draft] = useState<Draft>(() => JSON.parse(sessionStorage.getItem(key) ?? "{}"));
  const [tooYoung, setTooYoung] = useState(draft.age === "No");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [missing, setMissing] = useState<string[]>([]);

  // Opening the rules can make a phone drop this tab, so the answers are kept until they are sent.
  const save = (e: React.FormEvent<HTMLFormElement>) => {
    const answers = Object.fromEntries(new FormData(e.currentTarget)) as Draft;
    sessionStorage.setItem(key, JSON.stringify(answers));
    setTooYoung(answers.age === "No");
    if (missing.length) setMissing(unanswered(e.currentTarget).map(({ name }) => name));
  };

  // Runs for every question without an answer. Ours stay on the page, the browser's own messages show one at a time and go away.
  const complain = (e: React.InvalidEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fields = unanswered(e.currentTarget);
    setMissing([...new Set(fields.map(({ name }) => name))]); // A radio group has one field per choice.
    if (fields[0] === (e.target as Element)) fields[0].focus();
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
  const describe = (...ids: (string | false | undefined)[]) => ids.filter(Boolean).join(" ") || undefined;
  return (
    <form id="questions" onSubmit={send} onChange={save} onInvalidCapture={complain} className="grid grid-cols-1 gap-(--section)">
      <Part title="About you" number={1}>
        <Row {...age} group>
          <Pills id="age" options={age.options} picked={draft.age} />
          <p role="status" className="mt-4 font-bold empty:hidden">{tooYoung && "Sorry, you must be old enough to use Discord to join the staff team."}</p>
          <Missing id="age" show={missing.includes("age")}>Choose yes or no.</Missing>
        </Row>
        <Row {...zone}>
          <span className="relative block">
            <select id="zone" name="zone" required defaultValue={draft.zone ?? ""} aria-invalid={missing.includes("zone") || undefined} aria-describedby="zone-hint zone-missing" className={`${box} min-h-14 cursor-pointer appearance-none truncate rounded-full pr-14 pl-6`}>
              <option value="" disabled>Choose your time zone</option>
              {zone.options.map((o) => <option key={o}>{o}</option>)}
            </select>
            <Icon name="arrow" className="pointer-events-none absolute top-1/2 right-5 size-6 -translate-y-1/2 rotate-90" />
          </span>
          <Missing id="zone" show={missing.includes("zone")}>Choose your time zone.</Missing>
        </Row>
        <Row {...hours} group>
          <Pills id="hours" options={hours.options} picked={draft.hours} />
          <Missing id="hours" show={missing.includes("hours")}>Choose how many hours.</Missing>
        </Row>
      </Part>

      <Part title="Your role" id="role-title" number={2}>
        <RolePicker picked={draft.role} />
        <div className="not-has-[svg]:hidden pb-5"><Missing id="role" show={missing.includes("role")}>Choose a role.</Missing></div>
      </Part>

      <Part title="Your experience" number={3}>
        {(questions.experience as Question[]).map((q) => (
          <Row key={q.id} {...q}>
            <textarea id={q.id} name={q.id} required={!q.optional} maxLength={maxAnswer} defaultValue={draft[q.id]} aria-invalid={missing.includes(q.id) || undefined}
              aria-describedby={describe((q.hint || q.optional) && `${q.id}-hint`, !q.optional && `${q.id}-missing`)}
              className={`${box} block field-sizing-content max-h-[60svh] min-h-32 resize-none`} />
            {!q.optional && <Missing id={q.id} show={missing.includes(q.id)}>Write an answer.</Missing>}
          </Row>
        ))}
      </Part>

      <Part title="Last check" number={4}>
        <div className="grid gap-x-16 gap-y-8 border-t py-8 md:grid-cols-2">
          <div>
            <h3 className="text-item">Staff terms and conditions</h3>
            <ol className="prose mt-4 list-decimal space-y-2 pl-6">{terms.map((t) => <li key={t}>{t}</li>)}</ol>
          </div>
          <div className="flex flex-col items-start gap-5">
            {agreements.map(({ id, text }) => (
              <div key={id}>
                <label className="relative flex min-h-11 cursor-pointer items-start gap-4 font-bold">
                  <input type="checkbox" name={id} value="yes" required defaultChecked={Boolean(draft[id])} aria-invalid={missing.includes(id) || undefined} aria-describedby={`${id}-missing`} className={cover} />
                  <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-lg border-2 border-foreground *:scale-0 *:transition-[scale] *:duration-200 *:ease-glide peer-checked:bg-foreground peer-checked:text-background peer-checked:*:scale-100 ${ring}`}><Icon name="check" /></span>
                  <span>{text}</span>
                </label>
                {id === "rules" && <a href={site.rules} target="_blank" rel="noreferrer" className="text-link ml-11">Read the server rules</a>}
                <Missing id={id} show={missing.includes(id)}>Tick this box to go on.</Missing>
              </div>
            ))}
            <SubmitNote />
            <Button type="submit" size="lg" disabled={sending || tooYoung}>{sending ? "Sending…" : "Send application"}</Button>
            <p role="alert" className="prose font-bold empty:hidden">
              {problem ? problems[problem] : missing.length > 0 && `${missing.length === 1 ? "One answer is" : `${missing.length} answers are`} still missing. Look for the notes in the form.`}
            </p>
          </div>
        </div>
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
    <div aria-busy={!name} className="page sections">
      <Opening
        title={["Your turn"]}
        icon="apply"
        text={<><p>{name ? `You’re applying as ${name}.` : "One moment."} It takes about 5 minutes.</p><p>Never share passwords, login codes or your home address here.</p></>}
        actions={<a href="#questions" className={buttonVariants({ size: "lg" })}>Start</a>}
      />
      {name && <Form name={name} />}
    </div>
  );
}
