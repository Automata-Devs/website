import { projects } from '../src/lib/site.ts';

/** One release of one of our projects, as GET /updates.json lists it for the home page. */
export type Update = { slug: string; project: string; version: string; title: string; date: string; url: string };

const KEY = 'https://updates.cache/v1';
const HOURS = 1;

/** The newest releases of our public repositories on GitHub, newest first. Kept for an hour, so GitHub is asked a few times an hour at most. */
export async function updates(ctx: { waitUntil(promise: Promise<unknown>): void }): Promise<Response> {
  const cache = (caches as unknown as { default: Cache }).default;
  const kept = await cache.match(KEY);
  if (kept) return kept;
  const lists = await Promise.all(projects.map(async (p): Promise<Update[]> => {
    const repo = new URL(p.source).pathname.slice(1);
    const res = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=3`, {
      headers: { 'user-agent': 'automata-devs-website', accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(5000),
    }).catch(() => null);
    if (!res?.ok) return [];
    const releases = (await res.json()) as { tag_name: string; name: string | null; published_at: string | null; html_url: string; draft: boolean }[];
    return releases
      .filter((r) => !r.draft && r.published_at)
      .map((r) => ({ slug: p.slug, project: p.name, version: r.tag_name, title: r.name?.trim() || r.tag_name, date: r.published_at!, url: r.html_url }));
  }));
  const newest = lists.flat().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  const answer = Response.json(newest, { headers: { 'cache-control': `public, max-age=${newest.length ? HOURS * 3600 : 300}` } });
  // An empty answer usually means GitHub said no: keep it only briefly, so the next visitor asks again.
  if (newest.length) ctx.waitUntil(cache.put(KEY, answer.clone()));
  return answer;
}
