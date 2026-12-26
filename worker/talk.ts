// Private chats on the website. Not Discord: the words stay in our database, and only the two people can read them.
import { access as accessFeature } from '../src/lib/dashboard.ts';
import { guildOf, memberOf, namesOf, onTeam, type Member, type User } from './discord.ts';
import type { Env } from './env.ts';
import { ready } from './schema.ts';
import { readStored } from './settings.ts';

type Who = { id: string; name: string };
type Line = { id: number; user_id: string; text: string; at: number };
type Prefs = { display: string; pronouns: string; messages: number };
type Limit = { limit(input: { key: string }): Promise<{ success: boolean }> };

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
const isId = (value: string | null): value is string => !!value && /^\d{17,20}$/.test(value);
const pair = (a: string, b: string) => (a < b ? [a, b] : [b, a]) as [string, string];
const face = (user: Pick<User, 'id'> & { avatar?: string | null }) => `/mentions/picture/${user.id}/${user.avatar ?? Number((BigInt(user.id) >> 22n) % 6n)}`;

/** A line people can send: up to 1,000 characters, and no hidden controls or HTML. */
const words = (value: unknown) => {
  if (typeof value !== 'string') return;
  const text = value.replace(/\r\n/g, '\n').trim();
  return text && text.length <= 1000 && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f<>]/.test(text) ? text : undefined;
};

const prefsOf = (env: Env, id: string) => env.DB.prepare('SELECT display, pronouns, messages FROM user_settings WHERE user_id = ?').bind(id).first<Prefs>();

/** Staff as the About page means it, including the owner. Someone outside the server is not. */
async function hosts(env: Env, member: Member | undefined) {
  if (!member || member.user.bot) return false;
  const [guild, { access }] = await Promise.all([guildOf(env), readStored(env, [accessFeature] as never)]);
  return member.user.id === guild.owner_id || onTeam(guild, (access as { staff: string[] }).staff, member);
}

/** What the page shows for one person. Discord is asked once per opening, not on every refresh. */
async function shown(env: Env, id: string) {
  const [member, prefs] = await Promise.all([memberOf(env, id).catch(() => undefined), prefsOf(env, id)]);
  const username = member?.user.username ?? (await namesOf(env, [id])).get(id) ?? 'Someone';
  return {
    member, opted: prefs?.messages === 1, host: await hosts(env, member),
    name: prefs?.display || member?.user.global_name || username,
    username: member?.user.username ?? username,
    picture: face(member?.user ?? { id }),
    ...(prefs?.pronouns && { pronouns: prefs.pronouns }),
  };
}

const talkOf = (env: Env, a: string, b: string) => {
  const [low, high] = pair(a, b);
  return env.DB.prepare('SELECT id FROM talks WHERE low = ? AND high = ?').bind(low, high).first<{ id: number }>();
};

const linesFrom = async (env: Env, talk: number, me: string, after: number) => {
  const { results } = await env.DB.prepare('SELECT id, user_id, text, at FROM talk_lines WHERE talk_id = ? AND id > ? ORDER BY id LIMIT 100').bind(talk, after).all<Line>();
  return results.map((line) => ({ id: line.id, mine: line.user_id === me, text: line.text, at: line.at }));
};

/** Newest lines when the page opens. Later asks only bring what was written after `after`. */
async function read(env: Env, me: Who, them: string, after: number | null) {
  const talk = await talkOf(env, me.id, them);
  if (after === null) {
    const [person, mine] = await Promise.all([shown(env, them), shown(env, me.id)]);
    if (!(person.opted && person.host) && !(mine.opted && mine.host) && !talk) return json({ error: 'closed' }, 403);
    const { results } = talk
      ? await env.DB.prepare('SELECT id, user_id, text, at FROM talk_lines WHERE talk_id = ? ORDER BY id DESC LIMIT 100').bind(talk.id).all<Line>()
      : { results: [] as Line[] };
    const open = (person.opted && person.host) || !!(talk && mine.opted && mine.host);
    return json({
      name: person.name, username: person.username, picture: person.picture, ...(person.pronouns && { pronouns: person.pronouns }), open,
      lines: results.reverse().map((line) => ({ id: line.id, mine: line.user_id === me.id, text: line.text, at: line.at })),
    });
  }
  const [mine, theirs] = await Promise.all([prefsOf(env, me.id), prefsOf(env, them)]);
  // The staff check already happened when the page opened. This only follows the switch.
  const open = theirs?.messages === 1 || !!(talk && mine?.messages === 1);
  return json({ open, lines: talk ? await linesFrom(env, talk.id, me.id, after) : [] });
}

async function inbox(env: Env, me: Who) {
  const { results } = await env.DB.prepare(`
    SELECT t.low, t.high, l.text, l.at FROM talks t
    JOIN talk_lines l ON l.id = (SELECT id FROM talk_lines WHERE talk_id = t.id ORDER BY id DESC LIMIT 1)
    WHERE t.low = ? OR t.high = ? ORDER BY l.id DESC LIMIT 40
  `).bind(me.id, me.id).all<{ low: string; high: string; text: string; at: number }>();
  const talks = await Promise.all(results.map(async (row) => {
    const id = row.low === me.id ? row.high : row.low;
    const person = await shown(env, id);
    return { with: id, name: person.name, picture: person.picture, text: row.text, at: row.at };
  }));
  return json({ name: me.name, talks });
}

async function send(request: Request, env: Env & { SAVE_LIMIT: Limit }, me: Who) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return json({ error: 'failed' }, 403);
  if (!(await env.SAVE_LIMIT.limit({ key: `talk:${me.id}` })).success) return json({ error: 'busy' }, 429);
  if (!(Number(request.headers.get('content-length') ?? NaN) <= 8000)) return json({ error: 'failed' }, 413);
  const body = Object(await request.json().catch(() => null)) as { with?: unknown; text?: unknown };
  const text = words(body.text);
  const them = typeof body.with === 'string' ? body.with : '';
  if (!text) return json({ error: 'text' }, 400);
  if (!isId(them) || them === me.id) return json({ error: 'closed' }, 403);
  await ready(env);
  const [person, talk] = await Promise.all([shown(env, them), talkOf(env, me.id, them)]);
  const meToo = await shown(env, me.id);
  // You can write to someone who opened messages, and they can write back for as long as theirs stay open.
  const open = (person.opted && person.host) || !!(talk && meToo.opted && meToo.host);
  if (!open) return json({ error: 'closed' }, 403);
  const [low, high] = pair(me.id, them);
  if (!talk) await env.DB.prepare('INSERT INTO talks (low, high, created_at) VALUES (?, ?, ?)').bind(low, high, Date.now()).run();
  const saved = talk ?? await talkOf(env, me.id, them);
  const at = Date.now();
  await env.DB.prepare('INSERT INTO talk_lines (talk_id, user_id, text, at) VALUES (?, ?, ?, ?)').bind(saved!.id, me.id, text, at).run();
  const line = await env.DB.prepare('SELECT id FROM talk_lines WHERE talk_id = ? AND at = ? ORDER BY id DESC LIMIT 1').bind(saved!.id, at).first<{ id: number }>();
  return json({ ok: true, line: { id: line!.id, mine: true, text, at } });
}

/** GET and POST /talk. Signed-in people only, and only a chat they are in. */
export async function talk(request: Request, env: Env & { SAVE_LIMIT: Limit }, me: Who | null) {
  const url = new URL(request.url);
  if (request.method === 'GET' && !url.searchParams.get('with')) {
    await ready(env);
    return me ? inbox(env, me) : json({ name: null, talks: [] });
  }
  if (!me) return request.method === 'POST' ? json({ error: 'signin' }, 401) : json({ name: null });
  const them = url.searchParams.get('with') ?? (request.method === 'POST' ? null : '');
  if (request.method === 'GET') {
    if (!isId(them) || them === me.id) return json({ error: 'closed' }, 403);
    await ready(env);
    const after = url.searchParams.has('after') ? Number(url.searchParams.get('after')) : null;
    return read(env, me, them, after !== null && Number.isInteger(after) && after >= 0 ? after : null);
  }
  if (request.method === 'POST') return send(request, env, me);
  return new Response('Method not allowed', { status: 405 });
}
