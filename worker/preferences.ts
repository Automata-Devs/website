import type { Env } from './env.ts';
import { TEAM_CACHE } from './team.ts';
import { ready } from './schema.ts';

/** What a signed-in person can change. The Discord account itself stays on Discord. */
export type Prefs = {
  display: string; pronouns: string;
  look: 'cream' | 'ink' | 'device'; motion: 'device' | 'less';
  size: 'normal' | 'large'; space: 'normal' | 'compact'; links: 'always' | 'hover';
  named: boolean; clock: '24' | '12';
  contrast: 'normal' | 'high'; width: 'normal' | 'wide';
  start: 'overview' | 'applications' | 'messages' | 'last'; confirm: boolean;
  listed: boolean; messages: boolean;
};
export const blank: Prefs = { display: '', pronouns: '', look: 'cream', motion: 'device', size: 'normal', space: 'normal', links: 'always', named: false, clock: '24', contrast: 'normal', width: 'normal', start: 'overview', confirm: true, listed: true, messages: false };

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
  if (body.look !== 'cream' && body.look !== 'ink' && body.look !== 'device') return 'look';
  if (body.motion !== 'device' && body.motion !== 'less') return 'motion';
  if (body.size !== 'normal' && body.size !== 'large') return 'size';
  if (body.space !== 'normal' && body.space !== 'compact') return 'space';
  if (body.links !== 'always' && body.links !== 'hover') return 'links';
  if (typeof body.named !== 'boolean') return 'named';
  if (body.clock !== '24' && body.clock !== '12') return 'clock';
  const contrast = body.contrast ?? 'normal', width = body.width ?? 'normal', start = body.start ?? 'overview', confirm = body.confirm ?? true;
  if (contrast !== 'normal' && contrast !== 'high') return 'contrast';
  if (width !== 'normal' && width !== 'wide') return 'width';
  if (start !== 'overview' && start !== 'applications' && start !== 'messages' && start !== 'last') return 'start';
  if (typeof confirm !== 'boolean') return 'confirm';
  if (typeof body.listed !== 'boolean') return 'listed';
  if (typeof body.messages !== 'boolean') return 'messages';
  return { display, pronouns, look: body.look, motion: body.motion, size: body.size, space: body.space, links: body.links, named: body.named, clock: body.clock, contrast, width, start, confirm, listed: body.listed, messages: body.messages };
}

type Row = { display: string; pronouns: string; look: string; motion: string; size: string; space: string; links: string; named: number; clock: string; contrast: string; width: string; start: string; confirm: number; listed: number; messages: number };

/** What this person saved, or the defaults when they never have. */
export async function savedPrefs(env: Pick<Env, 'DB'>, userId: string): Promise<Prefs> {
  await ready(env);
  const row = await env.DB.prepare('SELECT display, pronouns, look, motion, size, space, links, named, clock, contrast, width, start, confirm, listed, messages FROM user_settings WHERE user_id = ?').bind(userId).first<Row>();
  if (!row) return { ...blank };
  return {
    display: row.display,
    pronouns: row.pronouns,
    look: row.look === 'ink' || row.look === 'device' ? row.look : 'cream',
    motion: row.motion === 'less' ? 'less' : 'device',
    size: row.size === 'large' ? 'large' : 'normal',
    space: row.space === 'compact' ? 'compact' : 'normal',
    links: row.links === 'hover' ? 'hover' : 'always',
    named: row.named === 1,
    clock: row.clock === '12' ? '12' : '24',
    contrast: row.contrast === 'high' ? 'high' : 'normal',
    width: row.width === 'wide' ? 'wide' : 'normal',
    start: row.start === 'applications' || row.start === 'messages' || row.start === 'last' ? row.start : 'overview',
    confirm: row.confirm !== 0,
    listed: row.listed !== 0,
    messages: row.messages === 1,
  };
}

const same = (prefs: Prefs) => prefs.display === '' && prefs.pronouns === '' && prefs.look === 'cream' && prefs.motion === 'device' && prefs.size === 'normal' && prefs.space === 'normal' && prefs.links === 'always' && !prefs.named && prefs.clock === '24' && prefs.contrast === 'normal' && prefs.width === 'normal' && prefs.start === 'overview' && prefs.confirm && prefs.listed && !prefs.messages;

/** Saves them, or forgets the row when everything is back to the default. The About page may show the name, so its cache goes too. */
export async function writePrefs(env: Pick<Env, 'DB'>, userId: string, prefs: Prefs) {
  await ready(env);
  if (same(prefs)) await env.DB.prepare('DELETE FROM user_settings WHERE user_id = ?').bind(userId).run();
  else await env.DB.prepare('INSERT INTO user_settings (user_id, display, pronouns, look, motion, size, space, links, named, clock, contrast, width, start, confirm, listed, messages, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET display = excluded.display, pronouns = excluded.pronouns, look = excluded.look, motion = excluded.motion, size = excluded.size, space = excluded.space, links = excluded.links, named = excluded.named, clock = excluded.clock, contrast = excluded.contrast, width = excluded.width, start = excluded.start, confirm = excluded.confirm, listed = excluded.listed, messages = excluded.messages, updated_at = excluded.updated_at').bind(userId, prefs.display, prefs.pronouns, prefs.look, prefs.motion, prefs.size, prefs.space, prefs.links, prefs.named ? 1 : 0, prefs.clock, prefs.contrast, prefs.width, prefs.start, prefs.confirm ? 1 : 0, prefs.listed ? 1 : 0, prefs.messages ? 1 : 0, Date.now()).run();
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
