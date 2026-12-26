import type { Env } from './env.ts';
import { TEAM_CACHE } from './team.ts';
import { ready } from './schema.ts';

/** What a signed-in person can change. The Discord account itself stays on Discord. */
export type Prefs = { display: string; pronouns: string; look: 'cream' | 'ink'; motion: 'device' | 'less'; listed: boolean; messages: boolean };
export const blank: Prefs = { display: '', pronouns: '', look: 'cream', motion: 'device', listed: true, messages: false };

const clean = (value: unknown, max: number) => {
  if (typeof value !== 'string') return;
  const text = value.replace(/\s+/g, ' ').trim();
  return text.length <= max && !/[\u0000-\u001f<>]/.test(text) ? text : undefined;
};

/** The values as they may be saved, or a short word about what is wrong. */
export function readPrefs(sent: unknown): Prefs | string {
  const body = Object(sent) as Record<string, unknown>;
  const display = clean(body.display, 32);
  const pronouns = clean(body.pronouns, 20);
  if (display === undefined) return 'name';
  if (pronouns === undefined) return 'pronouns';
  if (body.look !== 'cream' && body.look !== 'ink') return 'look';
  if (body.motion !== 'device' && body.motion !== 'less') return 'motion';
  if (typeof body.listed !== 'boolean') return 'listed';
  if (typeof body.messages !== 'boolean') return 'messages';
  return { display, pronouns, look: body.look, motion: body.motion, listed: body.listed, messages: body.messages };
}

type Row = { display: string; pronouns: string; look: string; motion: string; listed: number; messages: number };

/** What this person saved, or the defaults when they never have. */
export async function savedPrefs(env: Pick<Env, 'DB'>, userId: string): Promise<Prefs> {
  await ready(env);
  const row = await env.DB.prepare('SELECT display, pronouns, look, motion, listed, messages FROM user_settings WHERE user_id = ?').bind(userId).first<Row>();
  if (!row) return { ...blank };
  return {
    display: row.display,
    pronouns: row.pronouns,
    look: row.look === 'ink' ? 'ink' : 'cream',
    motion: row.motion === 'less' ? 'less' : 'device',
    listed: row.listed !== 0,
    messages: row.messages === 1,
  };
}

const same = (prefs: Prefs) => prefs.display === '' && prefs.pronouns === '' && prefs.look === 'cream' && prefs.motion === 'device' && prefs.listed && !prefs.messages;

/** Saves them, or forgets the row when everything is back to the default. The About page may show the name, so its cache goes too. */
export async function writePrefs(env: Pick<Env, 'DB'>, userId: string, prefs: Prefs) {
  await ready(env);
  if (same(prefs)) await env.DB.prepare('DELETE FROM user_settings WHERE user_id = ?').bind(userId).run();
  else await env.DB.prepare('INSERT INTO user_settings (user_id, display, pronouns, look, motion, listed, messages, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET display = excluded.display, pronouns = excluded.pronouns, look = excluded.look, motion = excluded.motion, listed = excluded.listed, messages = excluded.messages, updated_at = excluded.updated_at').bind(userId, prefs.display, prefs.pronouns, prefs.look, prefs.motion, prefs.listed ? 1 : 0, prefs.messages ? 1 : 0, Date.now()).run();
  await (globalThis as { caches?: { default?: { delete?(key: string): Promise<boolean> } } }).caches?.default?.delete?.(TEAM_CACHE);
}

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

/** GET and POST /settings/me. Anyone signed in may read and change only their own. */
export async function preferences(request: Request, env: Env & { SAVE_LIMIT: { limit(input: { key: string }): Promise<{ success: boolean }> } }, me: { id: string; name: string } | null) {
  if (request.method === 'GET') return json(me ? { name: me.name, ...(await savedPrefs(env, me.id)) } : { name: null });
  if (request.headers.get('origin') !== new URL(request.url).origin) return json({ error: 'failed' }, 403);
  if (!me) return json({ error: 'signin' }, 401);
  if (!(await env.SAVE_LIMIT.limit({ key: `settings:${me.id}` })).success) return json({ error: 'busy' }, 429);
  if (!(Number(request.headers.get('content-length') ?? NaN) <= 2000)) return json({ error: 'failed' }, 413);
  const prefs = readPrefs(await request.json().catch(() => null));
  if (typeof prefs === 'string') return json({ error: prefs }, 400);
  await writePrefs(env, me.id, prefs);
  return json({ ok: true });
}
