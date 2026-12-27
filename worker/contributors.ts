import { projects, site } from '../src/lib/site.ts';

/** One person on the About page, from the public contributor lists on GitHub. */
export type Contributor = { login: string; url: string; contributions: number; projects: string[] };

const KEY = 'https://contributors.cache/v2';
/** Accounts of AI tools. GitHub says they are people. */
const tools = new Set(['cursoragent', 'claude', 'copilot']);
const repos = [...projects.map((p) => ({ name: p.name, repo: new URL(p.source).pathname.slice(1) })), { name: 'Website', repo: new URL(site.github).pathname.slice(1) + '/website' }];

/** People who have commits in our public repositories, most commits first. Kept for a day. */
export async function contributors(ctx: { waitUntil(promise: Promise<unknown>): void }): Promise<Response> {
  const cache = (caches as unknown as { default: Cache }).default;
  const kept = await cache.match(KEY);
  if (kept) return kept;
  const lists = await Promise.all(repos.map(async ({ name, repo }) => {
    const res = await fetch(`https://api.github.com/repos/${repo}/contributors?per_page=100`, {
      headers: { 'user-agent': 'automata-devs-website', accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(5000),
    }).catch(() => null);
    if (!res?.ok) return null;
    const people = (await res.json()) as { login: string; html_url: string; contributions: number; type: string }[];
    return people.filter((p) => p.type === 'User' && p.contributions > 0 && !tools.has(p.login.toLowerCase())).map((p) => ({ ...p, project: name }));
  }));
  const byLogin = new Map<string, Contributor>();
  for (const person of lists.flatMap((list) => list ?? [])) {
    const seen = byLogin.get(person.login) ?? { login: person.login, url: person.html_url, contributions: 0, projects: [] };
    seen.contributions += person.contributions;
    if (!seen.projects.includes(person.project)) seen.projects.push(person.project);
    byLogin.set(person.login, seen);
  }
  const people = [...byLogin.values()].sort((a, b) => b.contributions - a.contributions || a.login.localeCompare(b.login));
  // GitHub sometimes says no for some repositories. Then the list isn't complete, so the next visitor asks again soon
  const complete = lists.every(Boolean);
  const answer = Response.json(people, { headers: { 'cache-control': `public, max-age=${complete ? 86400 : 300}` } });
  if (complete) ctx.waitUntil(cache.put(KEY, answer.clone()));
  return answer;
}
