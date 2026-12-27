"use client";

import { useEffect, useState } from "react";

type Contributor = { login: string; url: string; contributions: number; projects: string[] };

/** People with commits in our public repositories. Empty until GitHub has answered. */
export function Contributors() {
  const [people, setPeople] = useState<Contributor[] | null>(null);
  useEffect(() => {
    fetch("/contributors.json", { signal: AbortSignal.timeout(8000) })
      .then((res) => (res.ok ? (res.json() as Promise<Contributor[]>) : []))
      .then(setPeople)
      .catch(() => setPeople([]));
  }, []);
  if (!people) return <p className="text-muted-foreground">Looking up who has contributed…</p>;
  if (!people.length) return <p className="prose">The contributor list could not be read just now. The code is on <a href="https://github.com/Automata-Devs" className="text-link">GitHub</a>.</p>;
  return (
    <>
      <p className="prose">People with commits in our public repositories on GitHub, including the website.</p>
      <ul className="mt-4 divide-y rounded-panel border">
        {people.map((person) => (
          <li key={person.login} className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0">
              <a href={person.url} className="font-bold">{person.login}</a>
              <p className="truncate text-base text-muted-foreground">{person.projects.join(" · ")}</p>
            </div>
            <p className="ml-auto shrink-0 text-base text-muted-foreground">{person.contributions} {person.contributions === 1 ? "commit" : "commits"}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
