export type Refused = { error: string };
/**
 * Asks for something now, unless `first` is false, and then again every so many milliseconds while someone looks at the page.
 * `got` hears of every new answer, and of every try in a row that failed. The function it returns stops it.
 */
export function follow<T>(path: string, every: number, got: (answer: T | Refused, missed: number) => void, first = true) {
  const stop = new AbortController();
  let timer: ReturnType<typeof setTimeout>;
  let due = false;
  let before = "";
  let missed = 0;
  const ask = async (live: boolean) => {
    due = false;
    let text = "";
    let answer: T | Refused;
    try {
      const res = await fetch(live ? `${path}${path.includes("?") ? "&" : "?"}live` : path, { signal: AbortSignal.any([stop.signal, AbortSignal.timeout(20000)]) });
      text = await res.text();
      answer = JSON.parse(text);
    } catch {
      answer = { error: "failed" };
    }
    if (stop.signal.aborted) return;
    const refused = !!Object(answer).error;
    missed = refused ? missed + 1 : 0;
    if (refused || text !== before) got(answer, missed);
    before = refused ? "" : text;
    // Longer and longer when it keeps failing, so we don't make it worse.
    if (every) timer = setTimeout(next, every * 2 ** Math.min(missed, 3));
  };
  const next = () => {
    if (document.hidden) due = true;
    else ask(true);
  };
  document.addEventListener("visibilitychange", () => { if (due) next(); }, { signal: stop.signal });
  if (first) ask(false);
  else timer = setTimeout(next, every);
  return () => {
    stop.abort();
    clearTimeout(timer);
  };
}
