import { audit } from '../audit.ts';
import { discord, DiscordError, permission, type Channel, type User } from '../discord.ts';
import type { Env } from '../env.ts';
import { ask, type Turn } from './assistant.ts';
import { form, post, Problem, slow, update, whisper, type Dispatch, type Part, type Use } from './kit.ts';
import { button, card, cut, icon, input, label, line, message, quote, row, text, type Component } from './ui.ts';

type Ticket = { id: number; user_id: string; topic: string; thread_id: string | null; claimed_by: string | null; status: string };

/** Answers of the AI. Together they stay close to what Cloudflare gives for free each day. After that, staff answer. */
const PER_TICKET = 15, PER_DAY = 150;
/** Members often write a few short messages in a row. The AI answers them together. */
const PAUSE = 3000;

const helper = (use: Use) => use.can(permission.server) || use.member.roles.some((r) => use.settings.tickets.roles.includes(r));
const mine = async (use: Use) => {
  const ticket = await use.env.DB.prepare("SELECT * FROM tickets WHERE id = ? AND status = 'open'").bind(Number(use.args[0])).first<Ticket>();
  if (!ticket) throw new Problem('This ticket is already closed.');
  return ticket;
};
const log = async (use: Use, body: Component) => { if (use.settings.tickets.channel) await post(use.env, use.settings.tickets.channel, message(body)).catch((error) => console.error('ticket log', error)); };

const person = (t: Ticket) => button(`ticket-staff:${t.id}`, 'Talk to a person', 'plain', 'people'), close = (t: Ticket) => button(`ticket-close:${t.id}`, 'Close', 'plain', 'lock');
const face = (t: Ticket, question: string, ai: boolean): Component => card('messages', `Ticket ${t.id}`, `**${t.topic}**  ·  <@${t.user_id}>\n${question}`, [
  line(), text(ai ? `${icon('bot')}Our AI assistant answers first and only sees this ticket. It runs at Cloudflare, and can be wrong. If it can’t help, or you ask for a person, someone from our staff joins and can read everything here.` : `${icon('clock')}Someone from our staff joins you here soon. You can already add more details.`),
  row(...(ai ? [person(t)] : []), close(t)),
]);

type Overwrite = { id: string; type: number; allow: string; deny: string };
/** Manage Threads shows every private thread in a channel, so there nobody but the bot keeps it. Administrators and the owner always see everything. */
async function seal(env: Env, channel: string) {
  const { permission_overwrites: now = [] } = await discord<{ permission_overwrites?: Overwrite[] }>(env, 'GET', `/channels/${channel}`);
  const bot = env.DISCORD_CLIENT_ID, all = env.GUILD_ID, fresh = (id: string, type: number) => now.find((o) => o.id === id) ?? { id, type, allow: '0', deny: '0' };
  // The bot first, so it never locks itself out
  for (const o of [fresh(bot, 1), fresh(all, 0), ...now.filter((o) => o.id !== bot && o.id !== all)]) {
    const allow = o.id === bot ? BigInt(o.allow) | permission.threads : BigInt(o.allow) & ~permission.threads;
    const deny = o.id === bot ? BigInt(o.deny) & ~permission.threads : o.id === all ? BigInt(o.deny) | permission.threads : BigInt(o.deny);
    if (allow !== BigInt(o.allow) || deny !== BigInt(o.deny)) await discord(env, 'PUT', `/channels/${channel}/permissions/${o.id}`, { type: o.type, allow: String(allow), deny: String(deny) }, 'Keeps tickets private');
  }
}

/** Asks staff to join, once per ticket. They get the topic, and read the rest after they take it. */
async function callStaff({ env, settings: s }: Dispatch, t: Ticket, why: string) {
  const { meta } = await env.DB.prepare("INSERT INTO ticket_steps (ticket_id, kind, at) VALUES (?, 'staff', ?) ON CONFLICT DO NOTHING").bind(t.id, Date.now()).run();
  if (!meta.changes) return;
  try {
    await post(env, s.tickets.channel || s.applications.channel, message([card('messages', `Ticket ${t.id} needs a person`, `<@${t.user_id}>  ·  **${t.topic}**`, [
      text('-# Only who takes it can open the ticket.'), row(button(`ticket-claim:${t.id}`, 'I’ll take this', 'main', 'check')),
    ]), text(s.tickets.roles.map((r) => `<@&${r}>`).join(' '))], { roles: s.tickets.roles }));
  } catch (error) {
    // So the button works again
    await env.DB.prepare("DELETE FROM ticket_steps WHERE ticket_id = ? AND kind = 'staff'").bind(t.id).run();
    throw error;
  }
  await post(env, t.thread_id!, message(card('people', 'A person will help you', `${why} Someone from our staff joins you here soon.`)));
}

type Said = { id: string; type: number; author: User; content: string; components?: { type: number; content?: string; components?: { content?: string }[] }[] };
/** The conversation as the AI gets it: the question from the form, then what the member and the AI wrote. */
function turnsOf(env: Env, t: Ticket, said: Said[]): Turn[] {
  const turns = said.flatMap((m): Turn[] => {
    if (m.author.id === t.user_id) return m.content ? [{ role: 'user', content: m.content }] : [];
    const [first] = m.components ?? [];
    if (m.author.id !== env.DISCORD_CLIENT_ID || !first) return [];
    if (first.type === 10) return [{ role: 'assistant', content: first.content! }];
    // Everything below the first two lines of the first card is the question
    const [title, , ...question] = (first.components?.[0].content ?? '').split('\n');
    return title.endsWith(`Ticket ${t.id}`) ? [{ role: 'user', content: `Topic: ${t.topic}\n${question.join('\n').replace(/^> /gm, '').replace(/\\([\\*_~`|#])/g, '$1')}` }] : [];
  });
  // A long conversation keeps its question and its end, and the AI expects both sides to take turns
  return [...turns.slice(0, 1), ...turns.slice(1).slice(-12)].reduce<Turn[]>((all, turn) => {
    const last = all.at(-1);
    return last?.role === turn.role ? [...all.slice(0, -1), { role: turn.role, content: `${last.content}\n${turn.content}` }] : [...all, turn];
  }, []);
}

const waiting = (env: Env, id: number) => env.DB.prepare("SELECT 1 FROM tickets WHERE id = ?1 AND status = 'open' AND claimed_by IS NULL AND NOT EXISTS (SELECT 1 FROM ticket_steps WHERE ticket_id = ?1 AND kind = 'staff')").bind(id).first();

/** Lets the AI answer what the member wrote last, or calls staff. */
async function reply(where: Dispatch, t: Ticket, latest?: string) {
  const { env, settings } = where, thread = t.thread_id!;
  try {
    const said = await discord<Said[]>(env, 'GET', `/channels/${thread}/messages?limit=50`);
    // The member wrote more in the meantime, and that message gets the answer
    if (latest && said.find((m) => m.author.id === t.user_id)?.id !== latest) return;
    const { meta } = await env.DB.prepare(`INSERT INTO ticket_steps (ticket_id, kind, at) SELECT ?1, 'answer', ?2
      WHERE (SELECT COUNT(*) FROM ticket_steps WHERE ticket_id = ?1) < ?3 AND (SELECT COUNT(*) FROM ticket_steps WHERE kind = 'answer' AND at > ?2 - 86400000) < ?4`).bind(t.id, Date.now(), PER_TICKET, PER_DAY).run();
    if (!meta.changes) return await callStaff(where, t, 'Our AI assistant can’t answer more right now.');
    await discord(env, 'POST', `/channels/${thread}/typing`);
    const answer = await ask(env, settings, turnsOf(env, t, said.reverse()));
    // The member may have asked for a person or closed the ticket by now
    if (!(await waiting(env, t.id))) return;
    if (!answer) return await callStaff(where, t, 'This one is better answered by a person.');
    await post(env, thread, message([text(cut(answer, 3500)), text('-# Written by an AI, so it can be wrong.'), row(person(t), button(`ticket-close:${t.id}`, 'That’s all, close it', 'plain', 'check'))]));
  } catch (error) {
    console.error('ticket answer', error);
    await callStaff(where, t, 'Our AI assistant doesn’t work right now.');
  }
}

/** A new message in a ticket that the AI still answers. */
async function hear(where: Dispatch, m: { id: string; type: number; channel_id: string; content: string; author: User }) {
  const { env, settings } = where;
  if (m.author.bot || ![0, 19].includes(m.type)) return;
  const ticket = await env.DB.prepare("SELECT * FROM tickets WHERE user_id = ? AND status = 'open' AND thread_id = ?").bind(m.author.id, m.channel_id).first<Ticket>();
  if (!ticket || !(await waiting(env, ticket.id))) return;
  if (!settings.tickets.ai) return callStaff(where, ticket, 'Our AI assistant is switched off.');
  // A picture, or Discord doesn't let the bot read messages
  if (!m.content) return callStaff(where, ticket, 'Our AI assistant can only read text.');
  await new Promise((resolve) => setTimeout(resolve, PAUSE));
  if (await waiting(env, ticket.id)) await reply(where, ticket, m.id);
}

async function open(use: Use): Promise<Component> {
  const { env, settings: { tickets: s } } = use;
  if (!s.roles.length) throw new Problem('Tickets aren’t ready yet. Staff still have to choose who answers them.');
  const topic = String(use.values.topic);
  if (!s.topics.includes(topic)) throw new Problem('That topic no longer exists. Please try again.');

  const old = await env.DB.prepare("SELECT * FROM tickets WHERE user_id = ? AND status = 'open'").bind(use.user.id).first<Ticket>();
  if (old?.thread_id) {
    const thread = await discord<Channel & { thread_metadata?: { locked: boolean } }>(env, 'GET', `/channels/${old.thread_id}`).catch((error) => { if (error instanceof DiscordError && error.status === 404) return null; throw error; });
    if (thread && !thread.thread_metadata?.locked) throw new Problem(`You already have an open ticket: <#${old.thread_id}>`);
    // Staff deleted or locked the thread by hand
    await env.DB.prepare("UPDATE tickets SET status = 'closed' WHERE id = ?").bind(old.id).run();
  }
  // One open ticket each, also when someone sends the form twice at once
  const ticket = await env.DB.prepare('INSERT INTO tickets (user_id, topic, at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING RETURNING *').bind(use.user.id, topic, Date.now()).first<Ticket>();
  if (!ticket) throw new Problem('Your ticket is already being opened.');
  try {
    await seal(env, use.channel);
    const thread = await discord<{ id: string }>(env, 'POST', `/channels/${use.channel}/threads`, { name: cut(`${ticket.id} · ${use.user.username} · ${topic}`, 100), type: 12, invitable: false, auto_archive_duration: 10080 });
    await env.DB.prepare('UPDATE tickets SET thread_id = ? WHERE id = ?').bind(thread.id, ticket.id).run();
    await discord(env, 'PUT', `/channels/${thread.id}/thread-members/${use.user.id}`);
    await post(env, thread.id, message([face(ticket, quote(String(use.values.question)), s.ai), text(`-# <@${use.user.id}>`)], { users: [use.user.id] }));
    use.later(log(use, card('messages', `Ticket ${ticket.id} was opened`, `<@${use.user.id}>  ·  **${topic}**`)));
    const mine = { ...ticket, thread_id: thread.id };
    use.later((s.ai ? reply(use, mine) : callStaff(use, mine, 'Your ticket is open.')).catch((error) => console.error('ticket', error)));
    return card('check', 'Your ticket is open', `Continue in <#${thread.id}>.`);
  } catch (error) {
    await env.DB.prepare('DELETE FROM tickets WHERE id = ?').bind(ticket.id).run();
    throw error;
  }
}

export const ticketPanel = (title: string, body: string): Component => card('messages', title, body, [row(button('ticket', 'Open a ticket', 'main', 'messages'))]);

export const tickets: Part = {
  id: 'tickets',
  actions: {
    ticket: (use) => form('ticket-open', 'Open a ticket', [
      label('What is it about?', { type: 3, custom_id: 'topic', placeholder: 'Choose a topic', options: use.settings.tickets.topics.map((t) => ({ label: t, value: t })) }),
      label('How can we help?', input('question', { long: true, max: 1500 }), use.settings.tickets.ai ? 'An AI answers first. Never share a password or token, not even with staff.' : 'Never share a password or token, not even with staff.'),
    ]),
    'ticket-open': (use) => slow(use, () => open(use)),
    'ticket-staff': (use) => slow(use, async () => {
      const ticket = await mine(use);
      if (ticket.user_id !== use.user.id) throw new Problem('This isn’t your ticket.');
      await callStaff(use, ticket, 'You asked for a person.');
      return card('people', 'We told our staff', 'Someone joins you here soon.');
    }),
    'ticket-claim': async (use) => {
      if (!helper(use)) return whisper(card('lock', 'Staff only', 'Someone from our staff takes this ticket.'));
      const ticket = await use.env.DB.prepare("UPDATE tickets SET claimed_by = ? WHERE id = ? AND status = 'open' AND claimed_by IS NULL RETURNING *").bind(use.user.id, Number(use.args[0])).first<Ticket>();
      if (!ticket) return whisper(card('error', 'Too late', 'Someone else took this ticket, or it’s closed.'));
      try {
        await discord(use.env, 'PUT', `/channels/${ticket.thread_id}/thread-members/${use.user.id}`);
      } catch (error) {
        await use.env.DB.prepare('UPDATE tickets SET claimed_by = NULL WHERE id = ?').bind(ticket.id).run();
        throw error;
      }
      use.later(audit(use.env, use.user, 'bot', 'tickets', `Took ticket ${ticket.id}`));
      use.later(post(use.env, ticket.thread_id!, message(card('check', '', `${icon('check')}<@${use.user.id}> from our staff is here to help you, <@${ticket.user_id}>.`), { users: [ticket.user_id] })).catch((error) => console.error('ticket claim', error)));
      return update(card('messages', `Ticket ${ticket.id} has a person`, `<@${ticket.user_id}>  ·  **${ticket.topic}**\n${icon('check')}<@${use.user.id}> is helping in <#${ticket.thread_id}>.`));
    },
    'ticket-close': async (use) => {
      const ticket = await mine(use);
      if (ticket.user_id !== use.user.id && !helper(use)) return whisper(card('lock', 'This isn’t your ticket'));
      return form(`ticket-closed:${ticket.id}`, 'Close this ticket', [label('How did it end?', input('why', { long: true, max: 500, optional: true }), 'Optional. Everyone in the ticket sees it.')]);
    },
    'ticket-closed': (use) => slow(use, async () => {
      const ticket = await mine(use);
      if (ticket.user_id !== use.user.id && !helper(use)) throw new Problem('This isn’t your ticket.');
      const { meta } = await use.env.DB.prepare("UPDATE tickets SET status = 'closed' WHERE id = ? AND status = 'open'").bind(ticket.id).run();
      if (!meta.changes) throw new Problem('This ticket is already closed.');
      if (ticket.user_id !== use.user.id) await audit(use.env, use.user, 'bot', 'tickets', `Closed ticket ${ticket.id}`);
      const why = String(use.values.why ?? '').trim();
      const body = `Closed by <@${use.user.id}>.${why ? `\n${quote(why)}` : ''}`;
      await post(use.env, ticket.thread_id!, message(card('lock', `Ticket ${ticket.id} is closed`, body)));
      await log(use, card('lock', `Ticket ${ticket.id} was closed`, `<@${ticket.user_id}>  ·  **${ticket.topic}**\nClosed by <@${use.user.id}>.`));
      use.later(discord(use.env, 'PATCH', `/channels/${ticket.thread_id}`, { locked: true, archived: true }).catch((error) => console.error('ticket lock', error)));
      return card('check', 'Ticket closed', 'You can open a new one at any time.');
    }),
  },
  events: { MESSAGE_CREATE: hear },
};
