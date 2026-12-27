import { audit } from '../audit.ts';
import { discord, DiscordError, permission, type Channel, type User } from '../discord.ts';
import type { Env } from '../env.ts';
import { ask, type Turn } from './assistant.ts';
import { dm, form, post, Problem, slow, update, whisper, type Answer, type Dispatch, type Event, type Part, type Use } from './kit.ts';
import { transcript } from './transcript.ts';
import { button, card, cut, emoji, icon, input, label, line, message, plain, quote, row, text, type Component } from './ui.ts';

/** thread_id is the ticket's channel. It was a thread at first. */
type Ticket = { id: number; user_id: string; topic: string; thread_id: string | null; claimed_by: string | null; rating: number | null; status: string };

/** The buttons the member uses to rate the staff member who took the ticket. */
export const ticketRateRow = (id: number): Component => row(...[1, 2, 3, 4, 5].map((n) => ({ type: 2, style: 2, label: `${n}`, custom_id: `ticketrate:${id}:${n}`, ...emoji('star') })));

/** Staff can take their own ticket, and then there is nobody to rate. */
const rateable = (t: Ticket) => !!t.claimed_by && t.claimed_by !== t.user_id;

const stars = (rating: number) => `${'★'.repeat(rating)}${'☆'.repeat(5 - rating)}`;

/** The member rates the staff member who took their ticket, once. */
export async function rateTicket(env: Env, event: Event): Promise<Answer> {
  const [, id, n] = event.data.custom_id!.split(':');
  const rating = Number(n), user = event.user?.id ?? event.member?.user.id;
  const rated = Number.isInteger(rating) && rating >= 1 && rating <= 5 && user && await env.DB.prepare("UPDATE tickets SET rating = ? WHERE id = ? AND user_id = ? AND status = 'closed' AND claimed_by <> user_id AND rating IS NULL RETURNING id")
    .bind(rating, Number(id), user).first();
  if (!rated) return whisper(card('error', 'That didn’t work', 'This ticket was already rated, nobody from staff took it, or it isn’t yours.'));
  const thanks = text(`You rated the staff member who helped you ${stars(rating)}. Thank you!`);
  const parts = event.message?.components ?? [];
  // Discord refuses a file that is sent back to it, so a message with one stays as it is
  const file = (part: Component): boolean => part.type === 13 || ((part.components as Component[] | undefined) ?? []).some(file);
  if (parts.some(file)) return whisper(thanks);
  const strip = (part: Component): Component | undefined => {
    if (part.type === 1 && (part.components as Component[] | undefined)?.some((button) => String(button.custom_id ?? '').startsWith('ticketrate:'))) return;
    if (!Array.isArray(part.components)) return part;
    return { ...part, components: [...(part.components as Component[]).map(strip).filter(Boolean), ...(part.type === 17 ? [thanks] : [])] };
  };
  const components = parts.map(strip).filter((part): part is Component => !!part);
  return update(components.length ? components : thanks);
}

/** Answers of the AI. Together they stay close to what Cloudflare gives for free each day. After that, staff answer. */
const PER_TICKET = 15, PER_DAY = 150;
/** Members often write a few short messages in a row. The AI answers them together, and shows that it types meanwhile. */
const PAUSE = 3000;

const helper = (use: Use) => use.can(permission.server) || use.member.roles.some((r) => use.settings.tickets.roles.includes(r));
const mine = async (use: Use) => {
  const ticket = await use.env.DB.prepare("SELECT * FROM tickets WHERE id = ? AND status = 'open'").bind(Number(use.args[0])).first<Ticket>();
  if (!ticket) throw new Problem('This ticket is already closed.');
  return ticket;
};
const log = async (use: Use, body: Component) => { if (use.settings.tickets.channel) await post(use.env, use.settings.tickets.channel, message(body)).catch((error) => console.error('ticket log', error)); };

const person = (t: Ticket) => button(`ticket-staff:${t.id}`, 'Talk to a person', 'plain', 'people'), close = (t: Ticket) => button(`ticket-close:${t.id}`, 'Close', 'plain', 'lock');
/** The database forgets a ticket after 3 months, so the button knows its channel. */
const remove = (t: Ticket) => row(button(`ticket-delete:${t.id}:${t.thread_id}`, 'Delete', 'bad', 'trash'));
const face = (t: Ticket, question: string, ai: boolean): Component => card('messages', `Ticket ${t.id}`, `**${t.topic}**  ·  <@${t.user_id}>\n${question}`, [
  line(), text(ai ? `${icon('bot')}Our AI assistant answers first and only sees this ticket. It runs at Cloudflare, and can be wrong. If it can’t help, or you ask for a person, someone from our staff joins and can read everything here.` : `${icon('clock')}Someone from our staff joins you here soon. You can already add more details.`),
  row(...(ai ? [person(t)] : []), close(t)),
]);

const VIEW = permission.view, SEND = 1n << 11n, HISTORY = 1n << 16n, talk = VIEW | SEND | HISTORY | (1n << 14n) | (1n << 15n);
/** Lets one person in, or changes what they may do there. */
const admit = (env: Env, channel: string, user: string, allow = talk, deny = 0n) => discord(env, 'PUT', `/channels/${channel}/permissions/${user}`, { type: 1, allow: String(allow), deny: String(deny) });
/** What the AI and the bot say in a ticket: a normal message, without a card or link previews. */
const speak = (env: Env, channel: string, content: string, users: string[] = []) => post(env, channel, { content, flags: 4, allowed_mentions: { parse: [], users } });

/** Sends the member what was written in their ticket. The ticket is closed either way. */
async function sendTranscript({ env, settings, user }: Use, t: Ticket, notice: string, why: string) {
  let sent;
  try {
    const file = await transcript(env, settings, t, notice);
    const data = new FormData();
    data.append('payload_json', JSON.stringify({ ...message(card('lock', `Ticket ${t.id} is closed`, `**${t.topic}**\n${user.id === t.user_id ? 'You closed it.' : `Closed by ${plain(user.username)} from our staff.`}${why && `\n${quote(why)}`}\n-# This is everything that was written in it.`, [
      { type: 13, file: { url: `attachment://${file.name}` } },
    ])), attachments: [{ id: 0, filename: file.name }] }));
    data.append('files[0]', file);
    sent = await dm(env, t.user_id, data);
    // On its own, because a message with a file can't be changed after the rating
    if (sent && rateable(t)) await dm(env, t.user_id, message(card('star', 'How did we do?', `Rate the staff member who helped you with ticket ${t.id}.`, [ticketRateRow(t.id)])));
  } catch (error) {
    console.error('ticket transcript', error);
  }
  if (!sent) await speak(env, t.thread_id!, `<@${t.user_id}>, I couldn’t send you a copy of this ticket. You may not accept messages from this server. You can still read it here until our staff delete it.`, [t.user_id]);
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
  await speak(env, t.thread_id!, `${why} Someone from our staff joins you here soon.`);
}

type Said = { id: string; type: number; author: User; content: string; components?: { components?: { content?: string }[] }[] };
/** The conversation as the AI gets it: the question from the form, then what the member and the AI wrote. */
function turnsOf(env: Env, t: Ticket, said: Said[]): Turn[] {
  const turns = said.flatMap((m): Turn[] => {
    if (m.author.id === t.user_id) return m.content ? [{ role: 'user', content: m.content }] : [];
    const [first] = m.components ?? [];
    if (m.author.id !== env.DISCORD_CLIENT_ID) return [];
    if (m.content) return [{ role: 'assistant', content: m.content }];
    // Everything below the first two lines of the first card is the question
    const [title, , ...question] = (first?.components?.[0].content ?? '').split('\n');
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
  const { env, settings } = where, channel = t.thread_id!;
  // Discord shows it for 10 seconds, or until the bot writes something
  const type = () => discord(env, 'POST', `/channels/${channel}/typing`);
  try {
    await type();
    await new Promise((resolve) => setTimeout(resolve, PAUSE));
    if (!(await waiting(env, t.id))) return;
    const said = await discord<Said[]>(env, 'GET', `/channels/${channel}/messages?limit=50`);
    // The member wrote more in the meantime, and that message gets the answer
    if (latest && said.find((m) => m.author.id === t.user_id)?.id !== latest) return;
    const { meta } = await env.DB.prepare(`INSERT INTO ticket_steps (ticket_id, kind, at) SELECT ?1, 'answer', ?2
      WHERE (SELECT COUNT(*) FROM ticket_steps WHERE ticket_id = ?1) < ?3 AND (SELECT COUNT(*) FROM ticket_steps WHERE kind = 'answer' AND at > ?2 - 86400000) < ?4`).bind(t.id, Date.now(), PER_TICKET, PER_DAY).run();
    if (!meta.changes) return await callStaff(where, t, 'Our AI assistant can’t answer more right now.');
    await type();
    const answer = await ask(env, settings, turnsOf(env, t, said.reverse()));
    // The member may have asked for a person or closed the ticket by now
    if (!(await waiting(env, t.id))) return;
    if (!answer) return await callStaff(where, t, 'This one is better answered by a person.');
    await speak(env, channel, cut(answer, 2000));
  } catch (error) {
    console.error('ticket answer', error);
    await callStaff(where, t, 'Our AI assistant doesn’t work right now.');
  }
}

/** A new message in a ticket that the AI still answers. */
async function hear(where: Dispatch, m: { id: string; type: number; channel_id: string; content: string; author: User; attachments?: unknown[]; sticker_items?: unknown[] }) {
  const { env, settings } = where;
  if (m.author.bot || ![0, 19].includes(m.type)) return;
  const ticket = await env.DB.prepare("SELECT * FROM tickets WHERE user_id = ? AND status = 'open' AND thread_id = ?").bind(m.author.id, m.channel_id).first<Ticket>();
  if (!ticket || !(await waiting(env, ticket.id))) return;
  if (!settings.tickets.ai) return callStaff(where, ticket, 'Our AI assistant is switched off.');
  // Without a text or anything else, Discord doesn't let the bot read messages
  if (!m.content) return callStaff(where, ticket, m.attachments?.length || m.sticker_items?.length ? 'Our AI assistant can only read text.' : 'Our AI assistant can’t read your messages right now.');
  await reply(where, ticket, m.id);
}

async function open(use: Use): Promise<Component> {
  const { env, settings: { tickets: s } } = use;
  if (!s.roles.length) throw new Problem('Tickets aren’t ready yet. Staff still have to choose who answers them.');
  const topic = String(use.values.topic);
  if (!s.topics.includes(topic)) throw new Problem('That topic no longer exists. Please try again.');

  const old = await env.DB.prepare("SELECT * FROM tickets WHERE user_id = ? AND status = 'open'").bind(use.user.id).first<Ticket>();
  if (old?.thread_id) {
    const channel = await discord<Channel>(env, 'GET', `/channels/${old.thread_id}`).catch((error) => { if (error instanceof DiscordError && error.status === 404) return null; throw error; });
    if (channel) throw new Problem(`You already have an open ticket: <#${old.thread_id}>`);
    // Staff deleted the channel by hand
    await env.DB.prepare("UPDATE tickets SET status = 'closed' WHERE id = ?").bind(old.id).run();
  }
  // One open ticket each, also when someone sends the form twice at once
  const ticket = await env.DB.prepare('INSERT INTO tickets (user_id, topic, at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING RETURNING *').bind(use.user.id, topic, Date.now()).first<Ticket>();
  if (!ticket) throw new Problem('Your ticket is already being opened.');
  let made: string | undefined;
  try {
    // Next to the panel. Only the owner and administrators can open it too, because Discord always shows them everything
    const { id } = await discord<{ id: string }>(env, 'POST', `/guilds/${env.GUILD_ID}/channels`, { name: `ticket-${ticket.id}`, type: 0, parent_id: use.event.channel?.parent_id ?? null, permission_overwrites: [
      { id: env.GUILD_ID, type: 0, allow: '0', deny: String(VIEW) }, ...[env.DISCORD_CLIENT_ID, use.user.id].map((user) => ({ id: user, type: 1, allow: String(talk), deny: '0' })),
    ] });
    made = id;
    await env.DB.prepare('UPDATE tickets SET thread_id = ? WHERE id = ?').bind(id, ticket.id).run();
    await post(env, id, message([face(ticket, quote(String(use.values.question)), s.ai), text(`-# <@${use.user.id}>`)], { users: [use.user.id] }));
    use.later(log(use, card('messages', `Ticket ${ticket.id} was opened`, `<@${use.user.id}>  ·  **${topic}**`)));
    const mine = { ...ticket, thread_id: id };
    use.later((s.ai ? reply(use, mine) : callStaff(use, mine, 'Your ticket is open.')).catch((error) => console.error('ticket', error)));
    return card('check', 'Your ticket is open', `Continue in <#${id}>.`);
  } catch (error) {
    await env.DB.prepare('DELETE FROM tickets WHERE id = ?').bind(ticket.id).run();
    if (made) await discord(env, 'DELETE', `/channels/${made}`).catch((e) => console.error('ticket channel', e));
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
        await admit(use.env, ticket.thread_id!, use.user.id);
      } catch (error) {
        await use.env.DB.prepare('UPDATE tickets SET claimed_by = NULL WHERE id = ?').bind(ticket.id).run();
        throw error;
      }
      use.later(audit(use.env, use.user, 'bot', 'tickets', `Took ticket ${ticket.id}`));
      use.later(speak(use.env, ticket.thread_id!, `<@${use.user.id}> from our staff is here to help you, <@${ticket.user_id}>.`, [ticket.user_id]).catch((error) => console.error('ticket claim', error)));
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
      const notice = await post(use.env, ticket.thread_id!, message(card('lock', `Ticket ${ticket.id} is closed`, `${body}\n-# This channel stays until our staff delete it.${rateable(ticket) ? '\nHow did the staff member who helped you do?' : ''}`, [remove(ticket), ...(rateable(ticket) ? [ticketRateRow(ticket.id)] : [])])));
      // Also here, because staff who didn't take the ticket can't open its channel
      await log(use, card('lock', `Ticket ${ticket.id} was closed`, `<@${ticket.user_id}>  ·  **${ticket.topic}**\nClosed by <@${use.user.id}>.`, [remove(ticket)]));
      // They can still read it
      use.later(admit(use.env, ticket.thread_id!, ticket.user_id, VIEW | HISTORY, SEND).catch((error) => console.error('ticket lock', error)));
      use.later(sendTranscript(use, ticket, notice.id, why).catch((error) => console.error('ticket transcript', error)));
      return card('check', 'Ticket closed', ticket.user_id !== use.user.id ? 'The member gets a copy of it in a DM.' : 'You get a copy of it in a DM, and can open a new one at any time.');
    }),
    'ticketrate': (use) => rateTicket(use.env, use.event),
    'ticket-delete': (use) => (helper(use)
      ? whisper(card('trash', `Delete ticket ${use.args[0]}?`, 'Its channel and every message in it are gone for good.', [row(button(`ticket-deleted:${use.args.join(':')}`, 'Delete it', 'bad', 'trash'))]))
      : whisper(card('lock', 'Staff only', 'Our staff delete closed tickets.'))),
    'ticket-deleted': (use) => slow(use, async () => {
      if (!helper(use)) throw new Problem('Only our staff can delete tickets.');
      const [id, channel] = use.args;
      await discord(use.env, 'DELETE', `/channels/${channel}`).catch((error) => { throw error instanceof DiscordError && error.status === 404 ? new Problem('This ticket is already deleted.') : error; });
      await audit(use.env, use.user, 'bot', 'tickets', `Deleted ticket ${id}`);
      await log(use, card('trash', `Ticket ${id} was deleted`, `Deleted by <@${use.user.id}>.`));
      return card('check', `Ticket ${id} is deleted`);
    }, 'update'),
  },
  events: { MESSAGE_CREATE: hear },
};
