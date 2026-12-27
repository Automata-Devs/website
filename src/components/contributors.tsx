"use client";

import { useEffect, useState } from "react";

type Contributor = { login: string; url: string; contributions: number; projects: string[] };

/** People with commits in our public repositories. A failed load is not shown as an empty list. */
export function Contributors() {
  const [people, setPeople] = useState<Contributor[] | null>();
  const [late, setLate] = useState(false);
  const look = () => {
    setLate(false);
    setPeople(undefined);
  };
  useEffect(() => {
    if (people !== undefined) return;
    fetch("/contributors.json", { signal: AbortSignal.timeout(8000) })
      .then((res) => (res.ok ? (res.json() as Promise<Contributor[]>) : null))
      .then(setPeople)
      .catch(() => setPeople(null));
  }, [people]);
  useEffect(() => {
    if (people !== undefined) return;
    const timer = setTimeout(() => setLate(true), 500);
    return () => clearTimeout(timer);
  }, [people]);
  if (people === undefined) {
    return late ? (
      <ul className="divide-y rounded-panel border">
        {[0, 1, 2].map((i) => <li key={i} className="h-14 bg-card/60" />)}
        <li role="status" className="sr-only">Looking up who has contributed…</li>
      </ul>
    ) : <div className="min-h-24" />;
  }
  if (people === null) {
    return (
      <div className="grid justify-items-start gap-4">
        <p className="prose">The contributor list could not be read just now. GitHub didn’t answer. The code is on <a href="https://github.com/Automata-Devs" className="text-link">GitHub</a>.</p>
        <button type="button" onClick={look} className="min-h-11 cursor-pointer rounded-full border-2 border-foreground px-4 font-bold">Try again</button>
      </div>
    );
  }
  if (!people.length) return <p className="prose">Nobody is listed yet. The code is on <a href="https://github.com/Automata-Devs" className="text-link">GitHub</a>.</p>;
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
