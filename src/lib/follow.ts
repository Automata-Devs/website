export type Refused = { error: string };

// One connection per page, on which worker/live.ts says that something changed. It is only there while someone looks at the page.
const listeners = new Set<(news: string) => void>();
let socket: WebSocket | undefined;
let again: ReturnType<typeof setTimeout> | undefined;
let failed = 0;
const spread = (news: string) => listeners.forEach((hear) => hear(news));

function connect() {
  clearTimeout(again);
  if (document.hidden || !listeners.size) {
    const old = socket;
    socket = undefined;
    old?.close();
    return;
  }
  if (socket) return;
  const mine = (socket = new WebSocket(`${location.origin.replace("http", "ws")}/live`));
  let answered = true;
  // A phone that changes its network can lose the connection without hearing about it.
  const check = setInterval(() => {
    if (!answered) return lost();
    answered = false;
    if (mine.readyState === WebSocket.OPEN) mine.send("ping");
  }, 20000);
  const lost = () => {
    clearInterval(check);
    if (mine !== socket) return;
    socket = undefined;
    mine.close();
    failed++;
    // Without a connection the page still asks now and then.
    if (failed > 2) spread("change");
    again = setTimeout(connect, Math.min(30000, 1000 * 2 ** failed) * (0.75 + Math.random() / 2));
  };
  mine.onopen = () => {
    failed = 0;
    // Something may have changed before this.
    spread("change");
  };
  mine.onmessage = ({ data }) => {
    answered = true;
    if (data !== "pong") spread(data);
  };
  mine.onclose = lost;
}
if (typeof document !== "undefined") document.addEventListener("visibilitychange", connect);

/** Hears every piece of news while the page is open. The function it returns stops it. */
export function listen(hear: (news: string) => void) {
  listeners.add(hear);
  connect();
  return () => {
    listeners.delete(hear);
    // The next section may listen right away.
    setTimeout(connect);
  };
}

/** Many changes at once, such as people who join together, are one new look. */
const GAP = 2000;

/**
 * Asks for something now, unless `first` is false, and again when it changed while someone looks at the page.
 * `also` names news that not every page needs: "counts" and "visits". With false it asks only once.
 * `got` hears of every new answer, and of every try in a row that failed. The function it returns stops it.
 */
export function follow<T>(path: string, also: string | false, got: (answer: T | Refused, missed: number) => void, first = true) {
  const stop = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let asking = false;
  let more = false;
  let before = "";
  let missed = 0;
  let last = 0;
  const soon = (ms: number) => {
    clearTimeout(timer);
    timer = setTimeout(ask, ms);
  };
  const ask = async () => {
    // Whoever comes back hears "change" once the connection is there again.
    if (document.hidden && also !== false) {
      missed = 0;
      return;
    }
    asking = true;
    more = false;
    last = Date.now();
    let text = "";
    let answer: T | Refused;
    try {
      const res = await fetch(path, { signal: AbortSignal.any([stop.signal, AbortSignal.timeout(20000)]) });
      text = await res.text();
      answer = JSON.parse(text);
    } catch {
      answer = { error: "failed" };
    }
    asking = false;
    if (stop.signal.aborted) return;
    const refused = !!Object(answer).error;
    missed = refused ? missed + 1 : 0;
    if (refused || text !== before) got(answer, missed);
    before = refused ? "" : text;
    // Longer and longer when it keeps failing, so we don't make it worse.
    if (also === false) return;
    if (refused) soon(5000 * 2 ** Math.min(missed - 1, 3));
    else if (more) soon(Math.max(0, last + GAP - Date.now()));
  };
  const deaf = also !== false && listen((news) => {
    if (news !== "change" && !also.includes(news)) return;
    if (asking) more = true;
    else if (!missed) soon(Math.max(0, last + GAP - Date.now()));
  });
  if (first) ask();
  return () => {
    stop.abort();
    clearTimeout(timer);
    if (deaf) deaf();
  };
}
