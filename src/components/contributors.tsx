"use client";

import { useEffect, useState } from "react";
import { useShown } from "@/components/loading";
import { Empty, Problem, Skeleton } from "@/components/ui/states";
import { count, textOf } from "@/lib/format";

type Contributor = { login: string; url?: string; contributions?: number; projects?: string[] };

const github = "https://github.com/Automata-Devs";

/** People with commits in our public repositories. A failed load is not shown as an empty list. */
export function Contributors() {
  const [people, setPeople] = useState<Contributor[] | null>();
  const [turn, setTurn] = useState(0);
  const waiting = people === undefined;
  const shown = useShown(waiting);
  const look = () => { setPeople(undefined); setTurn((n) => n + 1); };

  useEffect(() => {
    let stop = false;
    fetch("/contributors.json", { signal: AbortSignal.timeout(8000) })
      .then((res) => (res.ok ? (res.json() as Promise<Contributor[]>) : Promise.reject()))
      .then((body) => { if (!stop) setPeople(Array.isArray(body) ? body : []); })
      .catch(() => { if (!stop) setPeople(null); });
    return () => { stop = true; };
  }, [turn]);

  if (waiting || shown) {
    return (
      <Skeleton show={shown} label="Looking up who has contributed…">
        <ul className="divide-y rounded-panel border">
          {[0, 1, 2].map((i) => (
            <li key={i} className="flex items-center gap-3 px-4 py-3">
              <div className="grid min-w-0 flex-1 gap-2">
                <span className="block h-5 w-32 max-w-full rounded-full bg-card" />
                <span className="block h-4 w-48 max-w-full rounded-full bg-card" />
              </div>
              <span className="block h-4 w-16 shrink-0 rounded-full bg-card" />
            </li>
          ))}
        </ul>
      </Skeleton>
    );
  }
  if (people === null) {
    return (
      <Problem
        title="The contributor list didn’t load"
        text={<>GitHub didn’t answer. The code is on <a href={github} className="text-link">GitHub</a>.</>}
        onRetry={look}
        reference
      />
    );
  }
  const listed = people.filter((person) => person && typeof person === "object");
  if (!listed.length) {
    return (
      <Empty
        icon="people"
        title="No contributors listed yet"
        text="People with commits in our public repositories on GitHub show here, including the website."
        action={<a href={github} className="text-link">Open GitHub</a>}
      />
    );
  }
  return (
    <>
      <p className="prose">People with commits in our public repositories on GitHub, including the website.</p>
      <ul className="mt-4 divide-y rounded-panel border">
        {listed.map((person, i) => {
          const login = textOf(person.login, "Contributor");
          const projects = (Array.isArray(person.projects) ? person.projects : []).map((p) => textOf(p)).filter(Boolean);
          const url = typeof person.url === "string" && /^https?:\/\//.test(person.url) ? person.url : null;
          const commits = typeof person.contributions === "number" && Number.isFinite(person.contributions) ? person.contributions : null;
          return (
            <li key={`${login}-${i}`} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 grow">
                {url ? <a href={url} className="font-bold wrap-anywhere">{login}</a> : <span className="font-bold wrap-anywhere">{login}</span>}
                <p className="truncate text-base text-muted-foreground" title={projects.join(" · ") || undefined}>{projects.join(" · ") || "No projects listed"}</p>
              </div>
              <p className="ml-auto shrink-0 text-base text-muted-foreground">{commits === null ? "—" : <><span className="font-bold text-foreground">{count(commits)}</span> {commits === 1 ? "commit" : "commits"}</>}</p>
            </li>
          );
        })}
      </ul>
    </>
  );
}
