// Support chats on the website. The same AI as Discord tickets answers first. The words stay in our database.
import { AI_DAY, AI_EACH, ask, type Turn } from './bot/assistant.ts';
import { post, update, whisper, type Answer, type Event } from './bot/kit.ts';
import { button, card, message, plain, row, text } from './bot/ui.ts';
import { channelsOf, guildOf, memberOf, namesOf, permission } from './discord.ts';
import type { Env } from './env.ts';
import { ready } from './schema.ts';
import { readSettings, readStored } from './settings.ts';
import { access } from '../src/lib/dashboard.ts';

type Who = { id: string; name: string };
type Chat = { id: number; user_id: string; name: string; claimed_by: string | null; status: string; at: number };
type Line = { id: number; user_id: string; kind: string; text: string; at: number };
type Staff = { id: string; name: string; admin: boolean };
type Limit = { limit(input: { key: string }): Promise<{ success: boolean }> };

const PLACE = 'a private support chat on its website';
const PAUSE = 2000;
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

/** A line people can send: up to 1,000 characters, and no hidden controls or HTML. */
const words = (value: unknown) => {
  if (typeof value !== 'string') return;
  const text = value.replace(/\r\n/g, '\n').trim();
  return text && text.length <= 1000 && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f<>]/.test(text) ? text : undefined;
};

const face = (id: string) => `/mentions/picture/${id}/${Number((BigInt(id) >> 22n) % 6n)}`;

const openOf = (env: Env, user: string) => env.DB.prepare("SELECT * FROM support_chats WHERE user_id = ? AND status = 'open'").bind(user).first<Chat>();
const chatOf = (env: Env, id: number) => env.DB.prepare('SELECT * FROM support_chats WHERE id = ?').bind(id).first<Chat>();
const called = (env: Env, id: number) => env.DB.prepare("SELECT 1 FROM support_steps WHERE chat_id = ? AND kind = 'staff'").bind(id).first();
/** The AI still answers while nobody has asked for a person. */
const waiting = async (env: Env, chat: Chat) => chat.status === 'open' && !chat.claimed_by && !(await called(env, chat.id));

async function shown(env: Env, results: Line[], me: string) {
  const staff = [...new Set(results.filter((line) => line.kind === 'staff').map((line) => line.user_id))];
  const names = staff.length ? await namesOf(env, staff).catch(() => new Map<string, string>()) : new Map<string, string>();
  return results.map((line) => ({
    id: line.id, kind: line.kind, text: line.text, at: line.at, mine: line.kind === 'user' || line.kind === 'staff' ? line.user_id === me : false,
    name: line.kind === 'ai' ? 'Assistant' : line.kind === 'note' ? 'Support' : line.kind === 'staff' ? names.get(line.user_id) ?? 'Staff' : undefined,
    picture: line.kind === 'staff' || (line.kind === 'user' && line.user_id !== me) ? face(line.user_id) : undefined,
  }));
}

async function stateOf(env: Env, chat: Chat | null, me: string, after: number | null) {
  if (!chat) return { name: me, chat: null, lines: [], open: true, person: false, staff: null as string | null };
  const helper = chat.claimed_by ? (await namesOf(env, [chat.claimed_by]).catch(() => new Map<string, string>())).get(chat.claimed_by) ?? 'Staff' : null;
  const { results } = after === null
    ? await env.DB.prepare('SELECT id, user_id, kind, text, at FROM support_lines WHERE chat_id = ? ORDER BY id DESC LIMIT 100').bind(chat.id).all<Line>()
    : await env.DB.prepare('SELECT id, user_id, kind, text, at FROM support_lines WHERE chat_id = ? AND id > ? ORDER BY id LIMIT 100').bind(chat.id, after).all<Line>();
  return {
    chat: chat.id, open: chat.status === 'open', person: !!(await called(env, chat.id)) || !!chat.claimed_by,
    staff: helper, closed: chat.status !== 'open', lines: await shown(env, after === null ? results.reverse() : results, me),
  };
}

const add = (env: Env, chat: number, user: string, kind: string, text: string) =>
  env.DB.prepare('INSERT INTO support_lines (chat_id, user_id, kind, text, at) VALUES (?, ?, ?, ?, ?)').bind(chat, user, kind, text, Date.now()).run();

/** The conversation as the AI gets it. Notes are left out. */
async function turnsOf(env: Env, chat: number): Promise<Turn[]> {
  const { results } = await env.DB.prepare("SELECT kind, text FROM support_lines WHERE chat_id = ? AND kind IN ('user', 'ai', 'staff') ORDER BY id").bind(chat).all<{ kind: string; text: string }>();
  const turns = results.map((line): Turn => ({ role: line.kind === 'user' ? 'user' : 'assistant', content: line.text }));
  return [...turns.slice(0, 1), ...turns.slice(1).slice(-12)].reduce<Turn[]>((all, turn) => {
    const last = all.at(-1);
    return last?.role === turn.role ? [...all.slice(0, -1), { role: turn.role, content: `${last.content}\n${turn.content}` }] : [...all, turn];
  }, []);
}

async function channels(env: Env) {
  return channelsOf(env).catch(() => [] as { id: string; name: string }[]);
}

/** Channel mentions become names, because this chat is not in Discord. */
const named = (text: string, known: { id: string; name: string }[]) => text.replace(/<#(\d+)>/g, (_, id) => `#${known.find((c) => c.id === id)?.name ?? 'channel'}`);

async function tellStaff(env: Env, chat: Chat, why: string) {
  const { meta } = await env.DB.prepare("INSERT INTO support_steps (chat_id, kind, at) VALUES (?, 'staff', ?) ON CONFLICT DO NOTHING").bind(chat.id, Date.now()).run();
  if (!meta.changes) return;
  try {
    const [settings, stored] = await Promise.all([readSettings(env), readStored(env, [access] as never)]);
    // Those who can take the chat, which are not always the roles for tickets
    const roles = stored.access.support as string[];
    await post(env, settings.tickets.channel || settings.applications.channel, message([card('messages', `Support chat ${chat.id} needs a person`, `**${plain(chat.name)}**\n${why}`, [
      text('-# Answer it on the staff dashboard, under Support.'),
      row(button(`support-claim:${chat.id}`, 'I’ll take this', 'main', 'check')),
    ]), ...(roles.length ? [text(roles.map((role) => `<@&${role}>`).join(' '))] : [])], { roles }));
  } catch (error) {
    // The chat still waits on the dashboard, so the visitor is not stuck when Discord refuses
    console.error('support alert', error);
  }
  await add(env, chat.id, 'note', 'note', `${why} Someone from our staff joins you here soon.`);
}

/** Lets the AI answer the last thing the visitor wrote, or calls staff. */
export async function answer(env: Env, chatId: number, latest: number) {
  const chat = await chatOf(env, chatId);
  if (!chat || !(await waiting(env, chat))) return;
  const settings = await readSettings(env);
  if (!settings.tickets.ai) return tellStaff(env, chat, 'Our AI assistant is switched off.');
  await new Promise((resolve) => setTimeout(resolve, PAUSE));
  const fresh = await chatOf(env, chatId);
  if (!fresh || !(await waiting(env, fresh))) return;
  const last = await env.DB.prepare("SELECT id FROM support_lines WHERE chat_id = ? AND kind = 'user' ORDER BY id DESC LIMIT 1").bind(chatId).first<{ id: number }>();
  // They wrote more in the meantime, and that message gets the answer
  if (last?.id !== latest) return;
  const { meta } = await env.DB.prepare(`INSERT INTO support_steps (chat_id, kind, at) SELECT ?1, 'answer', ?2
    WHERE (SELECT COUNT(*) FROM support_steps WHERE chat_id = ?1) < ?3
    AND (SELECT COUNT(*) FROM ticket_steps WHERE kind = 'answer' AND at > ?2 - 86400000) + (SELECT COUNT(*) FROM support_steps WHERE kind = 'answer' AND at > ?2 - 86400000) < ?4`)
    .bind(chatId, Date.now(), AI_EACH, AI_DAY).run();
  if (!meta.changes) return tellStaff(env, fresh, 'Our AI assistant can’t answer more right now.');
  try {
    const reply = await ask(env, settings, await turnsOf(env, chatId), PLACE);
    if (!(await waiting(env, (await chatOf(env, chatId))!))) return;
    if (!reply) return tellStaff(env, fresh, 'This one is better answered by a person.');
    await add(env, chatId, 'ai', 'ai', named(reply, await channels(env)).slice(0, 2000));
  } catch (error) {
    console.error('support answer', error);
    if (await waiting(env, (await chatOf(env, chatId))!)) await tellStaff(env, fresh, 'Our AI assistant doesn’t work right now.');
  }
}

async function visitor(request: Request, env: Env & { SAVE_LIMIT: Limit }, me: Who | null, later: (work: Promise<unknown>) => void) {
  await ready(env);
  if (request.method === 'GET') {
    if (!me) return json({ name: null });
    const url = new URL(request.url);
    const after = url.searchParams.has('after') ? Number(url.searchParams.get('after')) : null;
    const chat = await openOf(env, me.id) ?? await env.DB.prepare('SELECT * FROM support_chats WHERE user_id = ? ORDER BY id DESC LIMIT 1').bind(me.id).first<Chat>();
    return json({ name: me.name, ...(await stateOf(env, chat ?? null, me.id, after !== null && Number.isInteger(after) && after >= 0 ? after : null)) });
  }
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  if (!me) return json({ error: 'signin' }, 401);
  if (request.headers.get('origin') !== new URL(request.url).origin) return json({ error: 'failed' }, 403);
  if (!(await env.SAVE_LIMIT.limit({ key: `support:${me.id}` })).success) return json({ error: 'busy' }, 429);
  if (!(Number(request.headers.get('content-length') ?? NaN) <= 8000)) return json({ error: 'failed' }, 413);
  const body = Object(await request.json().catch(() => null)) as { do?: unknown; text?: unknown };
  // A refresh starts a new session: the chat that was open ends, and this one begins empty
  if (body.do === 'start') {
    const old = await openOf(env, me.id);
    if (old) {
      await env.DB.prepare("UPDATE support_chats SET status = 'closed' WHERE id = ? AND status = 'open'").bind(old.id).run();
      await add(env, old.id, 'note', 'note', 'This chat ended because the page was refreshed.');
    }
    await env.DB.prepare('INSERT INTO support_chats (user_id, name, at) VALUES (?, ?, ?)').bind(me.id, me.name, Date.now()).run();
    const chat = await openOf(env, me.id);
    return json({ name: me.name, ...(await stateOf(env, chat ?? null, me.id, null)) });
  }
  if (body.do === 'person') {
    const chat = await openOf(env, me.id);
    if (!chat) return json({ error: 'closed' }, 409);
    await tellStaff(env, chat, 'You asked for a person.');
    return json({ ok: true });
  }
  if (body.do === 'close') {
    const chat = await openOf(env, me.id);
    if (!chat) return json({ error: 'closed' }, 409);
    await env.DB.prepare("UPDATE support_chats SET status = 'closed' WHERE id = ? AND status = 'open'").bind(chat.id).run();
    await add(env, chat.id, 'note', 'note', 'You closed this chat.');
    return json({ ok: true });
  }
  const text = words(body.text);
  if (!text) return json({ error: 'text' }, 400);
  let chat = await openOf(env, me.id);
  if (!chat) {
    await env.DB.prepare('INSERT INTO support_chats (user_id, name, at) VALUES (?, ?, ?)').bind(me.id, me.name, Date.now()).run();
    chat = await openOf(env, me.id);
  }
  if (!chat) return json({ error: 'failed' }, 500);
  await add(env, chat.id, me.id, 'user', text);
  const line = await env.DB.prepare('SELECT id, at FROM support_lines WHERE chat_id = ? ORDER BY id DESC LIMIT 1').bind(chat.id).first<{ id: number; at: number }>();
  if (await waiting(env, chat)) later(answer(env, chat.id, line!.id));
  return json({ ok: true, line: { id: line!.id, kind: 'user', text, at: line!.at, mine: true } });
}

async function staffChat(env: Env, staff: Staff, id: number) {
  const chat = await chatOf(env, id);
  if (!chat) return null;
  // A chat the AI still answers stays with the visitor, unless an administrator opens it.
  if (!staff.admin && chat.claimed_by !== staff.id && !(await called(env, chat.id))) return null;
  if (!staff.admin && chat.claimed_by && chat.claimed_by !== staff.id) return null;
  return chat;
}

async function staffView(env: Env, staff: Staff, url: URL) {
  const id = Number(url.searchParams.get('id'));
  if (url.searchParams.has('id')) {
    if (!Number.isInteger(id) || id < 1) return json({ error: 'closed' }, 404);
    const chat = await staffChat(env, staff, id);
    if (!chat) return json({ error: 'access' }, 403);
    const after = url.searchParams.has('after') ? Number(url.searchParams.get('after')) : null;
    const state = await stateOf(env, chat, staff.id, after !== null && Number.isInteger(after) && after >= 0 ? after : null);
    return json({ ...state, name: chat.name, user: chat.user_id, mine: chat.claimed_by === staff.id, waiting: !chat.claimed_by && !!(await called(env, chat.id)) });
  }
  const { results } = await env.DB.prepare(`
    SELECT c.id, c.user_id, c.name, c.claimed_by, c.status, c.at, l.text, l.at AS last
    FROM support_chats c
    LEFT JOIN support_lines l ON l.id = (SELECT id FROM support_lines WHERE chat_id = c.id ORDER BY id DESC LIMIT 1)
    WHERE c.status = 'open' AND (c.claimed_by = ? OR c.claimed_by IS NULL AND (? OR EXISTS (SELECT 1 FROM support_steps s WHERE s.chat_id = c.id AND s.kind = 'staff')))
    ORDER BY l.id DESC LIMIT 40
  `).bind(staff.id, staff.admin ? 1 : 0).all<{ id: number; user_id: string; name: string; claimed_by: string | null; text: string | null; last: number | null }>();
  return json({
    chats: results.map((chat) => ({ id: chat.id, name: chat.name, text: chat.text ?? '', at: chat.last ?? chat.id, mine: chat.claimed_by === staff.id, waiting: !chat.claimed_by })),
  });
}

/** Takes a chat, once. The visitor is told who joined. */
export async function claim(env: Env, staff: { id: string; name: string }, id: number) {
  const chat = await env.DB.prepare("UPDATE support_chats SET claimed_by = ? WHERE id = ? AND status = 'open' AND claimed_by IS NULL RETURNING *").bind(staff.id, id).first<Chat>();
  if (!chat) return null;
  await env.DB.prepare("INSERT INTO support_steps (chat_id, kind, at) VALUES (?, 'staff', ?) ON CONFLICT DO NOTHING").bind(chat.id, Date.now()).run();
  await add(env, chat.id, 'note', 'note', `${staff.name} from our staff is here to help you.`);
  return chat;
}

async function staffAct(request: Request, env: Env & { SAVE_LIMIT: Limit }, staff: Staff) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return json({ error: 'failed' }, 403);
  if (!(await env.SAVE_LIMIT.limit({ key: staff.id })).success) return json({ error: 'busy' }, 429);
  if (!(Number(request.headers.get('content-length') ?? NaN) <= 8000)) return json({ error: 'failed' }, 413);
  const body = Object(await request.json().catch(() => null)) as { do?: unknown; id?: unknown; text?: unknown };
  const id = Number(body.id);
  if (!Number.isInteger(id) || id < 1) return json({ error: 'closed' }, 400);
  if (body.do === 'take') {
    const chat = await staffChat(env, staff, id);
    if (!chat || chat.status !== 'open') return json({ error: 'closed' }, 409);
    if (chat.claimed_by && chat.claimed_by !== staff.id) return json({ error: 'taken' }, 409);
    if (!chat.claimed_by && !(await claim(env, staff, id))) return json({ error: 'taken' }, 409);
    return json({ ok: true });
  }
  const chat = await chatOf(env, id);
  if (!chat || chat.status !== 'open' || chat.claimed_by !== staff.id) return json({ error: 'access' }, 403);
  if (body.do === 'close') {
    await env.DB.prepare("UPDATE support_chats SET status = 'closed' WHERE id = ? AND status = 'open'").bind(id).run();
    await add(env, id, 'note', 'note', `${staff.name} closed this chat.`);
    return json({ ok: true });
  }
  const text = words(body.text);
  if (!text) return json({ error: 'text' }, 400);
  await add(env, id, staff.id, 'staff', text);
  return json({ ok: true });
}

/** GET and POST /support/chat. Anyone signed in, also someone who is not in the server. */
export const support = (request: Request, env: Env & { SAVE_LIMIT: Limit }, me: Who | null, later: (work: Promise<unknown>) => void) =>
  visitor(request, env, me, later).catch((error) => { console.error(error); return json({ error: 'failed' }, 500); });

/** GET and POST /dashboard/support, for staff who may answer. */
export async function staffSupport(request: Request, env: Env & { SAVE_LIMIT: Limit }, staff: Staff | null) {
  if (!staff) return json({ error: 'signin' }, 401);
  await ready(env);
  if (request.method === 'GET') return staffView(env, staff, new URL(request.url));
  if (request.method === 'POST') return staffAct(request, env, staff);
  return new Response('Method not allowed', { status: 405 });
}

/** Whether this staff member may answer website support. */
export async function maySupport(env: Env, me: Who) {
  const [member, guild, stored] = await Promise.all([
    memberOf(env, me.id).catch((error: { status?: number }) => { if (error.status !== 404) throw error; }),
    guildOf(env, true),
    readStored(env, [access] as never),
  ]);
  if (!member) return null;
  const roles = [env.GUILD_ID, ...member.roles];
  const admin = guild.owner_id === me.id || guild.roles.some((role) => roles.includes(role.id) && BigInt(role.permissions) & permission.admin);
  const allowed = admin || (stored.access.support as string[]).some((id) => member.roles.includes(id));
  return allowed ? { id: me.id, name: member.user.username, admin } : null;
}

/** The Discord button on the message that asks staff to take a website chat. */
export async function claimSupport(env: Env, event: Event): Promise<Answer> {
  const id = Number(event.data.custom_id!.split(':')[1]);
  const user = event.member?.user;
  if (!user || !Number.isInteger(id)) return whisper(card('error', 'That didn’t work', 'This chat is gone.'));
  const staff = await maySupport(env, { id: user.id, name: user.username });
  if (!staff) return whisper(card('lock', 'Staff only', 'Someone who answers support takes this chat.'));
  await ready(env);
  const chat = await claim(env, staff, id);
  if (!chat) return whisper(card('error', 'Too late', 'Someone else took this chat, or it’s closed.'));
  return update(card('messages', `Support chat ${chat.id} has a person`, `**${plain(chat.name)}**\n${plain(staff.name)} is helping on the staff dashboard.`));
}
