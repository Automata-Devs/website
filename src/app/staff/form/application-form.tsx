"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { BotCheck } from "@/components/bot-check";
import { Icon } from "@/components/icon";
import { useShown } from "@/components/loading";
import { Opening } from "@/components/opening";
import { SubmitNote } from "@/components/privacy-note";
import { Button, buttonVariants } from "@/components/ui/button";
import { agreements, canApply, fileSize, filesProblem, maxAnswer, questions, roleQuestions, terms, uploads, type Question } from "@/lib/application";
import { roles } from "@/lib/roles";
import { cover, ring, Tick } from "@/components/ui/field";
import { MentionField } from "@/components/ui/mention-field";
import { Choices, Missing, Required, Row } from "@/components/ui/question";
import { Select } from "@/components/ui/select";
import { Bone, Problem, Skeleton } from "@/components/ui/states";
import { SiteLink } from "@/components/live";
import { useSite } from "@/lib/live";

type Draft = Record<string, string>;

// worker/index.js answers with one of these when it can't take the application.
const problems: Record<string, React.ReactNode> = {
  signin: <>Your sign-in has ended. <a href="/login" className="underline underline-offset-4">Sign in again</a>, your answers stay here.</>,
  join: <>You’re not in our Discord server. <SiteLink to="discord" target="_blank" rel="noreferrer" className="underline underline-offset-4">Join it</SiteLink>, then send again.</>,
  answers: "Some answers are missing or not valid. Go back through the pages and send it again.",
  locked: "You already edited your application, or your request to edit it is still open. Check your status page.",
  reason: "Write why you want to edit your application, then send the request again.",
  files: "We can’t take one of your files. Use a PDF, Word (.docx), PNG or JPG that opens normally, or remove it.",
  closed: "We’re not taking applications for this role right now. Your answers are still here, so you can choose another role or try again later.",
  busy: "That was too many tries in a short time. Your answers are still here, so wait a minute and try again.",
  check: "We don’t know yet that you’re not a bot. Finish the check above, then send it again.",
  failed: "We couldn’t send your application. Your answers are still here, so wait a moment and try again.",
};

const RolePicker = ({ picked, onPick }: { picked?: string; onPick: (role: string) => void }) => {
  const open = useSite().applications.roles;
  return (
    <div role="radiogroup" aria-required aria-labelledby="role-ask" aria-describedby="role-missing">
      <p id="role-ask" className="border-t py-5 text-item font-bold">{questions.role[0].ask}<Required /></p>
      {roles.filter((r) => open.includes(r.name)).map((r) => (
        <label key={r.name} className="relative flex cursor-pointer items-center gap-5 border-t py-5">
          <input type="radio" name="role" value={r.name} required defaultChecked={picked === r.name} onChange={() => onPick(r.name)} className={cover} />
          <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-full border-2 border-foreground ${ring}`}>
            <span className="size-3.5 scale-0 rounded-full bg-foreground transition-[scale] duration-200 ease-glide in-[label:has(:checked)]:scale-100" />
          </span>
          <span className="min-w-0">
            <span className="block text-item font-bold wrap-anywhere">{r.name}</span>
            <span className="block wrap-anywhere">{r.about}</span>
          </span>
        </label>
      ))}
    </div>
  );
};

/** CVs and other documents. The browser can't keep them, so they go away on a reload. */
function Files({ files, onChange }: { files: File[]; onChange: (files: File[]) => void }) {
  const [wrong, setWrong] = useState<string>();
  const add = (more: File[]) => {
    const all = [...files, ...more];
    const problem = filesProblem(all);
    setWrong(problem);
    if (!problem) onChange(all);
  };
  return (
    <>
      <span className="relative inline-flex">
        {/* No name, because the draft holds only text. Empty after each choice, so the same file can be chosen again. */}
        <input id="files" type="file" multiple accept={Object.keys(uploads.types).map((t) => `.${t}`).join()} aria-describedby="files-hint files-wrong" onChange={(e) => { add([...e.target.files ?? []]); e.target.value = ""; }} className={cover} />
        <span aria-hidden className={`${buttonVariants({ variant: "outline" })} ${ring}`}>{files.length ? "Add another file" : "Choose files"}</span>
      </span>
      <ul className="mt-4 grid gap-2 empty:hidden">
        {files.map((file, i) => (
          <li key={i} className="flex items-center gap-4">
            <span className="min-w-0 truncate" title={file.name}>{file.name}</span>
            <span className="shrink-0 text-muted-foreground">{fileSize(file.size)}</span>
            <button type="button" aria-label={`Remove ${file.name}`} onClick={() => { setWrong(undefined); onChange(files.filter((f) => f !== file)); }} className="text-link cursor-pointer">Remove</button>
          </li>
        ))}
      </ul>
      <p id="files-wrong" role="status" className="mt-3 flex items-center gap-2 font-bold empty:hidden">{wrong && <><Icon name="error" />{wrong}</>}</p>
    </>
  );
}

const pages = ["About you", "Your role", "Your questions", "Last check"];

/** One answer: a choice, or the applicant's own words. */
function Answer({ question, draft, missing, describe }: { question: Question; draft: Draft; missing: string[]; describe: (...ids: (string | false | undefined)[]) => string | undefined }) {
  const { id, optional, options, hint } = question;
  if (options) return (
    <Row {...question} group>
      <Choices id={id} options={options} picked={draft[id]} />
      {!optional && <Missing id={id} show={missing.includes(id)}>Choose an answer.</Missing>}
    </Row>
  );
  return (
    <Row {...question}>
      <MentionField id={id} name={id} required={!optional} maxLength={maxAnswer} defaultValue={draft[id]} aria-invalid={missing.includes(id) || undefined}
        aria-describedby={describe((hint || optional) && `${id}-hint`, !optional && `${id}-missing`)}
        className="min-h-32" />
      {!optional && <Missing id={id} show={missing.includes(id)}>Write an answer.</Missing>}
    </Row>
  );
}

/** How far someone is: a bar per page, with their names where there is room. */
const Progress = ({ page }: { page: number }) => (
  <div role="progressbar" aria-label="Your application" aria-valuemin={1} aria-valuemax={pages.length} aria-valuenow={page} aria-valuetext={`Page ${page} of ${pages.length}, ${pages[page - 1]}`}>
    <p className="mb-3 font-bold">Page {page} of {pages.length}</p>
    <div className="grid grid-cols-4 gap-2 md:gap-3">
      {pages.map((title, i) => (
        <div key={title} className={i < page ? undefined : "text-muted-foreground"}>
          <div className="h-2 overflow-hidden rounded-full bg-border">
            <div className={`h-full origin-left rounded-full bg-foreground transition-[scale] duration-300 ease-glide ${i < page ? "" : "scale-x-0"}`} />
          </div>
          <p className={`mt-2 hidden md:block ${i === page - 1 ? "font-bold" : ""}`}>{title}</p>
        </div>
      ))}
    </div>
  </div>
);

/** One page of the form. The others stay in the document, so the form holds every answer for the role they chose. */
const Page = ({ number, page, children }: { number: number; page: number; children: React.ReactNode }) => (
  <section className="rise" data-page={number} hidden={number !== page} aria-labelledby={`page-${number}`}>
    <h1 id={`page-${number}`} tabIndex={-1} className="text-name outline-none">{pages[number - 1]}</h1>
    <p className="mt-3 mb-6 text-muted-foreground md:mb-8">Everything with a red<Required /><span className="sr-only"> star</span> is required.</p>
    <div className="border-b">{children}</div>
  </section>
);

const unanswered = (within: Element) => [...within.querySelectorAll<HTMLInputElement>("input:invalid, select:invalid, textarea:invalid")];
const missingOn = (form: HTMLFormElement, number: number) => [...new Set(unanswered(form.querySelector(`[data-page="${number}"]`)!).map(({ name }) => name))];
const labelOf = (id: string, role: string) =>
  agreements.find((a) => a.id === id)?.text ?? questions.you.find((q) => q.id === id)?.ask ?? [...questions.role, ...roleQuestions(role)].find((q) => q.id === id)?.ask ?? id;

function Form({ name, initial, edit }: { name: string; initial?: Draft; edit?: boolean }) {
  const router = useRouter();
  // In the address, so the browser's back button and a reload work. 0 is the start.
  const at = useSearchParams().get("page");
  const page = pages.findIndex((_, i) => at === `${i + 1}`) + 1;
  const key = `application:${name}${edit ? ":edit" : ""}`;
  const [draft, setDraft] = useState<Draft>(() => ({ ...initial, ...JSON.parse(sessionStorage.getItem(key) ?? "{}") }));
  const [incomplete, setIncomplete] = useState<{ page: number; ids: string[] }[]>();
  const [role, setRole] = useState(draft.role ?? "");
  const [tooYoung, setTooYoung] = useState(draft.age === "No");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [files, setFiles] = useState<File[]>([]);
  const [token, setToken] = useState<string>();
  const [tries, setTries] = useState(0);
  const [checked, setChecked] = useState<{ page: number; missing: string[]; tried?: boolean }>();
  const missing = checked?.page === page ? checked.missing : [];
  const [chosenZone, setChosenZone] = useState(draft.zone ?? "");
  const form = useRef<HTMLFormElement>(null);
  const shown = useRef(page);

  // A solved bot check clears the note that asked for it. Stable, because BotCheck redraws when this changes.
  const onToken = useCallback((value?: string) => {
    setToken(value);
    if (value) setProblem((now) => (now === "check" ? undefined : now));
  }, []);

  const go = (to: number) => {
    setIncomplete(undefined);
    window.history.pushState(null, "", to ? `?page=${to}${edit ? "&edit=1" : ""}` : edit ? "?edit=1" : location.pathname);
  };

  // A new page starts at its top, for the eyes and for screen readers.
  useEffect(() => {
    if (shown.current === page) return;
    shown.current = page;
    window.scrollTo(0, 0);
    document.getElementById(`page-${page}`)?.focus({ preventScroll: true });
  }, [page]);

  // The list of missing answers stands at the end, so the eyes go there when it opens.
  useEffect(() => {
    if (incomplete?.length && page === pages.length) document.getElementById("incomplete")?.focus();
  }, [incomplete, page]);

  // Opening the rules can make a phone drop this tab, so the answers are kept until they are sent.
  const save = (form: HTMLFormElement) => {
    // Answers for another role stay, so going back and choosing again does not wipe them. A field on the form replaces what was kept.
    const kept = { ...draft };
    for (const field of form.elements) {
      const name = "name" in field ? String(field.name) : "";
      if (name) delete kept[name];
    }
    const answers = { ...kept, ...Object.fromEntries(new FormData(form)) } as Draft;
    sessionStorage.setItem(key, JSON.stringify(answers));
    setDraft(answers);
    setTooYoung(answers.age === "No");
    // Only takes notes away. Questions someone has not reached yet stay without one.
    if (missing.length) {
      const open = new Set(unanswered(form.querySelector(`[data-page="${page}"]`)!).map(({ name }) => name));
      setChecked((now) => now && { ...now, missing: now.missing.filter((name) => open.has(name)) });
    }
    if (incomplete) setIncomplete(pages.map((_, i) => ({ page: i + 1, ids: missingOn(form, i + 1) })).filter((p) => p.ids.length));
    if (problem === "answers" && !pages.some((_, i) => missingOn(form, i + 1).length)) setProblem(undefined);
  };

  // Our own notes stay on the page, the browser's messages show one at a time and go away.
  const check = (number: number) => {
    const fields = unanswered(form.current!.querySelector(`[data-page="${number}"]`)!);
    setChecked({ page: number, missing: [...new Set(fields.map(({ name }) => name))], tried: true }); // A radio group has one field per choice.
    return fields;
  };

  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (sending) return;
    const [field] = check(page);
    if (field) return field.focus();
    if (page < pages.length) return go(page + 1);
    // Someone can open the last page by its address, or a role can close in the meantime.
    const left = pages.map((_, i) => ({ page: i + 1, ids: missingOn(form.current!, i + 1) })).filter((p) => p.ids.length);
    setIncomplete(left.length ? left : undefined);
    if (left.length) return setSending(false);
    if (!token) return setProblem("check");
    setSending(true);
    setProblem(undefined);
    const body = new FormData();
    body.append("answers", JSON.stringify({ ...Object.fromEntries(new FormData(e.currentTarget)), check: token }));
    files.forEach((file) => body.append("files", file));
    const error = await fetch(edit ? "/edit" : "/submit", { method: "POST", body }).then(async (res) => (res.ok ? undefined : ((await res.json()) as { error: string }).error)).catch(() => "failed");
    if (error && error !== "applied") {
      setProblem(Object.hasOwn(problems, error) ? error : "failed");
      setTries((n) => n + 1);
      return setSending(false);
    }
    sessionStorage.removeItem(key);
    router.replace(error ? "/staff" : edit ? "/staff" : "/done");
  };

  const [age, zone, hours] = questions.you;
  const describe = (...ids: (string | false | undefined)[]) => ids.filter(Boolean).join(" ") || undefined;
  return (
    <>
    {!page && <Start name={name} edit={edit} onStart={() => go(1)} />}
    <form ref={form} hidden={!page} noValidate onSubmit={send} onChange={(e) => save(e.currentTarget)} onBlur={(e) => {
      const field = e.target;
      if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement) || !field.name || field.disabled) return;
      if (field.required && !field.checkValidity()) setChecked((now) => ({ page, missing: [...new Set([...(now?.page === page ? now.missing : []), field.name])], tried: now?.page === page && now.tried }));
    }} className="grid grid-cols-1 gap-10 md:gap-14">
      <Progress page={page || 1} />

      <Page number={1} page={page}>
        <Row {...age} group>
          <Choices id="age" options={age.options} picked={draft.age} />
          <p role="status" className="mt-4 font-bold empty:hidden">{tooYoung && "Sorry, you must be old enough to use Discord to join the staff team."}</p>
          <Missing id="age" show={missing.includes("age")}>Choose yes or no.</Missing>
        </Row>
        <Row {...zone}>
          <Select id="zone" name="zone" required placeholder="Choose your time zone" value={chosenZone} options={zone.options.map((o) => ({ value: o, label: o }))} aria-invalid={missing.includes("zone") || undefined} aria-describedby="zone-hint zone-missing"
            // The dropdown is no native field, so the form doesn't notice a choice by itself.
            onChange={(value) => { flushSync(() => setChosenZone(value)); save(form.current!); }} />
          <Missing id="zone" show={missing.includes("zone")}>Choose your time zone.</Missing>
        </Row>
        <Row {...hours} group>
          <Choices id="hours" options={hours.options} picked={draft.hours} />
          <Missing id="hours" show={missing.includes("hours")}>Choose how many hours.</Missing>
        </Row>
      </Page>

      <Page number={2} page={page}>
        <RolePicker picked={role} onPick={setRole} />
        <div className="not-has-[svg]:hidden pb-5"><Missing id="role" show={missing.includes("role")}>Choose a role.</Missing></div>
      </Page>

      <Page number={3} page={page}>
        {role ? roleQuestions(role).map((q) => <Answer key={`${role}:${q.id}`} question={q} draft={draft} missing={missing} describe={describe} />) : <p className="border-t py-8">Choose a role on the previous page. Each role has its own questions.</p>}
      </Page>

      <Page number={4} page={page}>
        {edit ? (
          <div className="border-t py-8">
            <p className="text-item font-bold">Files</p>
            <p className="mt-1 text-muted-foreground">Files can’t be changed when you edit your application. The files you sent before stay with it.</p>
          </div>
        ) : (
          <Row id="files" ask="Do you want to add your CV or other documents?" hint={`Up to ${uploads.count} files and 10 MB together: PDF, Word (.docx), PNG or JPG. Leave out your home address and ID documents.`} optional>
            <Files files={files} onChange={(next) => { setFiles(next); if (problem === "files") setProblem(undefined); }} />
          </Row>
        )}
        <div className="grid gap-x-16 gap-y-8 border-t py-8 md:grid-cols-2">
          <div>
            <h2 className="text-item">Staff terms and conditions</h2>
            <ol className="prose mt-4 list-decimal space-y-2 pl-6">{terms.map((t) => <li key={t}>{t}</li>)}</ol>
          </div>
          <div className="flex flex-col items-start gap-5">
            {agreements.map(({ id, text }) => (
              <div key={id}>
                <label className="relative flex min-h-11 cursor-pointer items-start gap-4 font-bold">
                  <input type="checkbox" name={id} value="yes" required defaultChecked={Boolean(draft[id])} aria-invalid={missing.includes(id) || undefined} aria-describedby={`${id}-missing`} className={cover} />
                  <Tick />
                  <span>{text}<Required /></span>
                </label>
                {id === "rules" && <SiteLink to="rules" target="_blank" rel="noreferrer" className="text-link ml-11">Read the server rules</SiteLink>}
                <Missing id={id} show={missing.includes(id)}>Tick this box to go on.</Missing>
              </div>
            ))}
            {page === pages.length && <BotCheck key={tries} onToken={onToken} />}
            <SubmitNote />
          </div>
        </div>
      </Page>

      <div>
        {page === pages.length && incomplete && incomplete.length > 0 && (
          <div id="incomplete" tabIndex={-1} role="alert" className="mb-6 rounded-panel border-2 border-foreground p-6 outline-none">
            <p className="text-item font-bold">Some answers are still missing.</p>
            <p className="mt-1 text-muted-foreground">Fill them in before you send your application.</p>
            <ul className="mt-4 grid gap-4">
              {incomplete.map(({ page: number, ids }) => (
                <li key={number}>
                  <button type="button" className="text-link cursor-pointer font-bold" onClick={() => go(number)}>{pages[number - 1]}</button>
                  <ul className="mt-1 list-disc space-y-1 pl-6">
                    {ids.map((id) => <li key={id}>{labelOf(id, role)}</li>)}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        )}
        <p role="alert" className="prose mb-6 font-bold empty:hidden">
          {problem && page === pages.length ? problems[problem] : checked?.tried && missing.length > 0 && `${missing.length === 1 ? "One answer is" : `${missing.length} answers are`} still missing. Look for the notes on this page.`}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" size="lg" disabled={sending} onClick={() => go(page - 1)}>Back</Button>
          <Button type="submit" size="lg" loading={sending} disabled={sending || tooYoung} className="min-w-48">{page < pages.length ? "Next" : "Send application"}</Button>
        </div>
      </div>
    </form>
    </>
  );
}

const Start = ({ name, edit, onStart }: { name?: string; edit?: boolean; onStart?: () => void }) => (
  <Opening
    title={edit ? ["Edit your", "application"] : ["Your turn"]}
    icon="apply"
    text={edit
      ? <><p>{name ? `You’re editing the application of ${name}.` : "One moment."} Your answers are filled in. Change what you need and send it again.</p><p>You can edit your application once for free. Later edits need a request to the team.</p></>
      : <><p>{name ? `You’re applying as ${name}.` : "One moment."} It’s {pages.length} short pages and takes about 5 minutes.</p><p>Never share passwords, login codes or your home address here.</p></>}
    actions={<Button size="lg" disabled={!onStart} onClick={onStart}>Start</Button>}
  />
);

/** The application form. Only for people who are signed in and can apply: the start page explains the rest. */
export function ApplicationForm() {
  const editing = useSearchParams().get("edit") === "1";
  const [state, setState] = useState<{ name?: string; initial?: Draft }>();
  const [failed, setFailed] = useState(false);
  const [turn, setTurn] = useState(0);
  const waiting = !state && !failed;
  const shown = useShown(waiting);

  useEffect(() => {
    const stop = new AbortController();
    const signal = AbortSignal.any([stop.signal, AbortSignal.timeout(8000)]);
    const loadForm = async () => {
      try {
        if (editing) {
          const res = await fetch("/staff/edit", { signal });
          // Not being allowed to edit is an answer, so go back to the status page that says why.
          if (!res.ok) { location.replace("/staff"); return; }
          const info = (await res.json()) as { name?: string; state?: string; answers?: Draft };
          if (info.state === "available" && info.answers && info.name) setState({ name: info.name, initial: info.answers });
          else location.replace("/staff");
          return;
        }
        const res = await fetch("/staff/me", { signal });
        if (!res.ok) { location.replace("/staff"); return; }
        const me = (await res.json()) as { name: string | null; application: { decision: string | null } | null };
        if (me.name && canApply(me.application)) setState({ name: me.name });
        else location.replace("/staff");
      } catch {
        // A slow or missing answer keeps people here, so their saved answers and files are not lost to a reload.
        if (!stop.signal.aborted) setFailed(true);
      }
    };
    void loadForm();
    return () => stop.abort();
  }, [editing, turn]);

  if (waiting || shown) {
    return (
      <div aria-busy="true" className="page sections">
        <Skeleton show={shown} label={editing ? "Loading your application…" : "Opening the application form…"}>
          <Bone className="h-6 w-40" />
          <Bone className="mt-6 h-14 w-3/4 max-w-[18ch] rounded-2xl md:h-20" />
          <Bone className="mt-6 h-6 w-full max-w-[46ch]" />
          <Bone className="mt-2 h-6 w-4/5 max-w-[40ch]" />
          <Bone className="mt-8 h-14 w-36" />
        </Skeleton>
      </div>
    );
  }
  if (failed && !state) {
    return (
      <div className="page sections">
        <Problem
          title={editing ? "Your application didn’t load" : "The application form didn’t load"}
          text="Our server didn’t answer. Your saved answers are still on this device. Check your connection, then try again."
          onRetry={() => { setFailed(false); setTurn((n) => n + 1); }}
          reference
        />
      </div>
    );
  }
  return (
    <div className="page sections">
      {state?.name ? <Form name={state.name} initial={state.initial} edit={editing} /> : <Start edit={editing} />}
    </div>
  );
}
