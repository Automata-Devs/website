// The news page of the website (/news). Each entry is an announcement that staff chose to show there when the bot posted it.
import type { Env } from './env.ts';

/** One post on the news page, as GET /news.json lists it. `url` is the post in Discord. */
export type Story = { title: string; text: string; link: string | null; url: string; at: number };

/** Keeps an announcement for the news page. */
export function remember(env: Pick<Env, 'DB'>, { title, text, link, url }: Omit<Story, 'at' | 'link'> & { link?: string }) {
  return env.DB.prepare('INSERT INTO news (title, text, link, url, at) VALUES (?, ?, ?, ?, ?)').bind(title, text, link || null, url, Date.now()).run();
}

/** The newest 30 posts, newest first. Kept for a minute by browsers and Cloudflare. */
export async function news(env: Pick<Env, 'DB'>) {
  const { results } = await env.DB.prepare('SELECT title, text, link, url, at FROM news ORDER BY at DESC LIMIT 30').all<Story>();
  return Response.json(results, { headers: { 'cache-control': 'public, max-age=60' } });
}
