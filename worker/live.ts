// Open dashboards hear at once that something changed, and then ask for it themselves. worker/bot/presence.ts holds their connections.
import type { D1Database } from '@cloudflare/workers-types';
import type { Env } from './env.ts';

/** `change`: anything staff can see. `counts`: only how many members there are or are online. `visits`: only the numbers under Analytics. */
// typing:<tag> is someone who types in their DMs with the bot. Everyone signed in hears the news, so it holds no user id.
export type News = 'change' | 'counts' | 'visits' | 'dm' | `typing:${string}`;

/** The tag of a user in typing news. Only the chat with them knows it. */
export async function typingTag(env: Env, user: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.SIGNING_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`typing:${user}`)));
  return [...mac.slice(0, 9)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** The tables that the dashboard and the status page of an applicant show. */
const shown: Record<string, News> = { applications: 'change', leaves: 'change', appeals: 'change', cases: 'change', tickets: 'change', chat_closes: 'dm', chat_questions: 'dm', settings: 'change', dashboard_log: 'change', stats: 'visits' };

/** The same settings with a database that remembers which news there is, for one piece of work. */
export function watch<E extends Pick<Env, 'DB'>>(env: E) {
  const news = new Set<News>();
  const { DB } = env;
  const watched = {
    raw: DB,
    prepare(sql: string) {
      const table = sql.match(/^\s*(?:INSERT(?: OR \w+)? INTO|UPDATE|DELETE FROM)\s+(\w+)/i)?.[1];
      if (table && Object.hasOwn(shown, table)) news.add(shown[table]);
      return DB.prepare(sql);
    },
    batch: (list: Parameters<D1Database['batch']>[0]) => DB.batch(list),
  };
  return { env: { ...env, DB: watched as unknown as D1Database }, news };
}

/** Tells every open dashboard. Whatever goes wrong here must not undo what was done. */
export async function tell(env: Env, news: Set<News>) {
  try {
    if (news.size) await env.PRESENCE.get(env.PRESENCE.idFromName('bot')).fetch('https://presence/news', { method: 'POST', body: [...news].join() });
  } catch (error) {
    console.error('live', error);
  }
}
