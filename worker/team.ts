// The people on the dashboard: applications, members, and what staff do with them. worker/dashboard.js decides who gets in.
import { reactions, type Action, type Analytics, type ChatMessage, type Answers, type Application, type Chat, type Applications, type Bans, type Can, type Case, type Members, type Person } from '../src/lib/dashboard.ts';
import { appealsFor, decide } from './bot/appeals.ts';
import { applyButton, cannotGive, fire, rateRow, settle, settleEdit, STAFF_ROLE } from './bot/applications.ts';
import { closeReview, judged } from './bot/review.ts';
import { dm, edit, Problem, sentence, type Use } from './bot/kit.ts';
import { decideLeave, leaveFor, type Who } from './bot/leave.ts';
import { act, did, forget } from './bot/moderation.ts';
import { everyone, loadEmojis } from './bot/sync.ts';
import { born, card, message } from './bot/ui.ts';
import { discord, DiscordError, giveRole, guildOf, memberOf, namesOf, onTeam, permission, powers, rank, takeRole, type Member, type User } from './discord.ts';
import type { Env } from './env.ts';
import { typingTag } from './live.ts';
import { linker, named } from './mentions.ts';
import { ready } from './schema.ts';
import { readSettings, readStored } from './settings.ts';
import { access as accessFeature } from '../src/lib/dashboard.ts';

/** Who is asking, as worker/dashboard.js found them in Discord just now. */
export type Asker = Who;
type Embed = { title?: string; description?: string; fields?: { name: string; value: string }[] };
type Posted = { id: string; author: User & { avatar?: string | null }; content?: string; timestamp?: string; edited_timestamp?: string | null; embeds?: Embed[]; attachments?: { filename: string; size: number; url: string; content_type?: string }[]; referenced_message?: Posted | null; reactions?: { emoji: { name: string | null }; count: number; me: boolean }[] };

const DAY = 86400e3;
const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const can = ({ guild, member }: Asker) => {
  const mine = powers(guild, member.user.id, member.roles);
  return (needed: bigint) => !!(mine & permission.admin) || (mine & needed) === needed;
};
const canAll = (who: Asker): Can => {
  const may = can(who);
  return { decide: may(permission.server), approve: may(permission.server | permission.roles), roles: may(permission.roles), timeout: may(permission.timeout), kick: may(permission.kick), ban: may(permission.ban), fire: may(permission.server | permission.roles) };
};
/** Like Discord: only roles below your own highest one. */
const below = ({ guild, member }: Asker, position: number) => guild.owner_id === member.user.id || position < rank(guild, member.roles);
const givable = (who: Asker) => (can(who)(permission.roles) ? who.guild.roles.filter((r) => r.id !== who.guild.id && !r.managed && !(BigInt(r.permissions) & permission.admin) && below(who, r.position)).map((r) => r.id) : []);

const isStaff = ({ guild, access }: Asker, member: Member) => onTeam(guild, access.staff, member);

export async function members(env: Env, who: Asker): Promise<Members> {
  const people = (await everyone(env)).map((m): Person => ({
    id: m.user.id, name: m.user.username, ...(m.user.global_name && { shown: m.user.global_name }), bot: !!m.user.bot, joined: m.joined_at, roles: m.roles, staff: isStaff(who, m),
    ...(m.communication_disabled_until && Date.parse(m.communication_disabled_until) > Date.now() && { timeout: m.communication_disabled_until }),
  }));
  return { members: people.sort((a, b) => a.name.localeCompare(b.name)), can: canAll(who), give: givable(who) };
}

/** The moderation cases of one member, newest first. In Discord they need the same permission. */
export async function casesOf(env: Env, who: Asker, user: string): Promise<{ cases: Case[] }> {
  if (!can(who)(permission.timeout)) return { cases: [] };
  const { results } = await env.DB.prepare('SELECT id, kind, reason, moderator_id AS "by", until, at, (SELECT status FROM appeals WHERE case_id = cases.id) AS appeal FROM cases WHERE user_id = ? ORDER BY id DESC LIMIT 25').bind(user).all<Case>();
  const names = await namesOf(env, results.map((c) => c.by));
  return named(env, who.member, { cases: results.map((c) => ({ ...c, by: names.get(c.by ?? '') ?? null, at: c.at || null })) });
}

/** Who is banned now, also when that was done in Discord itself. */
export async function bansOf(env: Env, who: Asker): Promise<Bans> {
  if (!can(who)(permission.ban)) throw new Problem('You need the Ban Members permission in Discord to see who is banned.');
  // shortcut: the first 1,000 bans, ask for the next pages when there are ever more
  const [bans, ends] = await Promise.all([
    discord<{ reason: string | null; user: User }[]>(env, 'GET', `/guilds/${env.GUILD_ID}/bans?limit=1000`),
    env.DB.prepare("SELECT user_id, at FROM jobs WHERE kind = 'unban'").all<{ user_id: string; at: number }>(),
  ]);
  const until = new Map(ends.results.map((j) => [j.user_id, j.at]));
  return named(env, who.member, { bans: bans.map(({ user, reason }) => ({ id: user.id, name: user.username, ...(user.global_name && { shown: user.global_name }), reason, until: until.get(user.id) ?? null })).sort((a, b) => a.name.localeCompare(b.name)) });
}

const PAGE = 25;
export async function applications(env: Env, who: Asker, page: number): Promise<Applications> {
  const { results } = await env.DB.prepare('SELECT id, user_id AS user, created_at AS at, decision, role, decided_by AS "by", edits, edit_allowed AS editAllowed, edit_reason AS editReason, edit_asked_at AS editAskedAt FROM applications ORDER BY decision IS NOT NULL, created_at DESC, rowid DESC LIMIT ? OFFSET ?').bind(PAGE + 1, page * PAGE).all<Omit<Application, 'name' | 'editRequest'> & { editReason: string | null; editAskedAt: number | null }>();
  const shown = results.slice(0, PAGE);
  const names = await namesOf(env, shown.flatMap((a) => [a.user, a.by]));
  return {
    applications: shown.map(({ editReason, editAskedAt, ...a }) => ({
      ...a, editAllowed: !!a.editAllowed, name: names.get(a.user)!, by: a.by && names.get(a.by)!,
      editRequest: !a.decision && !a.editAllowed && editReason && editAskedAt ? { reason: editReason, at: editAskedAt } : null,
    })),
    more: results.length > PAGE, can: canAll(who), give: givable(who),
  };
}

export const appeals = async (env: Env, who: Asker, page: number) => named(env, who.member, await appealsFor(env, who.member.user.id, can(who), page, PAGE));

export const leave = async (env: Env, who: Asker, page: number) => named(env, who.member, await leaveFor(env, who, page, PAGE));

/** The message in the staff channel with the answers. They are only there, never in the database. */
async function postOf(env: Env, id: string) {
  const row = await env.DB.prepare('SELECT user_id, created_at FROM applications WHERE id = ?').bind(id).first<{ user_id: string; created_at: string }>();
  if (!row) throw new Problem('This application no longer exists.');
  const { applications: { channel } } = await readSettings(env);
  // An id in Discord holds its time, so this finds the messages from when the application came in
  const at = Date.parse(`${row.created_at.replace(' ', 'T')}Z`);
  const near = (BigInt(at - 1420070400000) << 22n);
  const found = await discord<Posted[]>(env, 'GET', `/channels/${channel}/messages?after=${near - (5000n << 22n)}&limit=25`).catch((error) => {
    if (error instanceof DiscordError && error.status < 500) return [];
    throw error;
  });
  // It is posted right away. A later message of the same person belongs to another try
  const post = found.reverse().find((m) => born(m.id) < at + 60e3 && m.author.id === env.DISCORD_CLIENT_ID && m.embeds?.some((e) => e.description === `User ID: ${row.user_id}`));
  return post && { channel, id: post.id, embeds: post.embeds!, files: post.attachments ?? [] };
}

export async function answersOf(env: Env, who: Asker, id: string): Promise<Answers> {
  const post = await postOf(env, id);
  return named(env, who.member, {
    answers: post?.embeds[0].fields ?? null,
    // Discord makes new addresses each time, which stop working after about a day
    files: post?.files.map(({ filename, size, url }) => ({ name: filename, size, url })) ?? [],
  });
}

// A question from the dashboard is plain text between these lines, so the chat can tell it from the bot's other DMs.
const ASKED = '-# A question from the staff team about your application', REPLY = '-# Just reply here. The staff team reads your answer.';
const asked = (text: string) => text.startsWith(`${ASKED}\n`) && text.endsWith(`\n${REPLY}`);
// What the bot says when staff close the chat or open it again. The chat knows these by their exact words.
const NOTES = {
  closed: '-# The staff team closed this chat about your application. You’ll get a DM here when there’s a decision.',
  opened: '-# The staff team opened the chat about your application again. Just reply here.',
} as const;
const noteOf = (text: string) => (Object.keys(NOTES) as (keyof typeof NOTES)[]).find((k) => NOTES[k] === text);
const applicantOf = async (env: Env, id: string) => {
  const row = await env.DB.prepare('SELECT user_id, created_at, decision FROM applications WHERE id = ?').bind(id).first<{ user_id: string; created_at: string; decision: string | null }>();
  if (!row) throw new Problem('This application no longer exists.');
  return row;
};
const dmOf = async (env: Env, user: string) => (await discord<{ id: string }>(env, 'POST', '/users/@me/channels', { recipient_id: user })).id;

/** The questions sent from the dashboard and what the applicant wrote to the bot since applying. Only Discord has them, never the database. */
export async function chatOf(env: Env, who: Asker, id: string): Promise<Chat> {
  const row = await applicantOf(env, id);
  const channel = await dmOf(env, row.user_id);
  const since = BigInt(Date.parse(`${row.created_at.replace(' ', 'T')}Z`) - 1420070400000) << 22n;
  // shortcut: the newest 100 messages, ask for older pages when a chat ever gets longer
  const found = await discord<Posted[]>(env, 'GET', `/channels/${channel}/messages?limit=100`).catch((error) => {
    if (error instanceof DiscordError && error.status < 500) return [];
    throw error;
  });
  const bot = env.DISCORD_CLIENT_ID;
  const belongs = (m: Posted) => m.author.id !== bot || asked(m.content ?? '') || !!noteOf(m.content ?? '');
  const say = (m: Posted) => (m.author.id === bot && asked(m.content ?? '') ? m.content!.slice(ASKED.length + 1, -REPLY.length - 1) : m.content ?? '');
  const messages = found.reverse()
    .filter((m) => BigInt(m.id) > since && belongs(m))
    .map((m) => {
      const mine = m.author.id === bot, event = mine ? noteOf(m.content ?? '') : undefined, to = m.referenced_message;
      return {
        id: m.id, mine, ...(event && { event }), text: event ? '' : say(m), at: m.timestamp ?? new Date(born(m.id)).toISOString(),
        ...(m.edited_timestamp && { edited: true }),
        files: (m.attachments ?? []).map(({ filename, url, content_type }) => ({ name: filename, url, image: !!content_type?.startsWith('image/') })),
        ...(to && belongs(to) && { reply: { id: to.id, mine: to.author.id === bot, text: say(to).slice(0, 200) } }),
        reactions: (m.reactions ?? []).filter((r) => r.emoji.name).map((r) => ({ emoji: r.emoji.name!, count: r.count, me: r.me })),
      };
    });
  // Who sent each question, and each close with its rating. Only the database knows those.
  const [sent, closes] = await Promise.all([
    env.DB.prepare('SELECT message_id, user_id FROM chat_questions WHERE application_id = ?').bind(id).all<{ message_id: string; user_id: string }>(),
    env.DB.prepare('SELECT message_id, closed_by, rating FROM chat_closes WHERE application_id = ?').bind(id).all<{ message_id: string; closed_by: string; rating: number | null }>(),
  ]);
  const senders = new Map(sent.results.map((q) => [q.message_id, q.user_id])), closers = new Map(closes.results.map((c) => [c.message_id, c]));
  const face = (user: string, avatar?: string | null) => (avatar ? `https://cdn.discordapp.com/avatars/${user}/${avatar}.png?size=80` : `https://cdn.discordapp.com/embed/avatars/${Number((BigInt(user) >> 22n) % 6n)}.png`);
  // Staff who asked or closed, with their own picture: the dashboard shows them, the applicant only sees the bot
  const staff = new Map(await Promise.all([...new Set([...senders.values(), ...closes.results.map((c) => c.closed_by)])].map(async (user) =>
    [user, await discord<User & { avatar?: string | null }>(env, 'GET', `/users/${user}`).catch(() => null)] as const)));
  const staffName = (user: string) => staff.get(user)?.username ?? `User ${user}`;
  for (const m of messages as ChatMessage[]) {
    const sender = senders.get(m.id);
    if (sender) { m.by = staffName(sender); m.face = face(sender, staff.get(sender)?.avatar); }
    const close = closers.get(m.id);
    if (close) m.closed = { by: staffName(close.closed_by), rating: close.rating };
  }
  // Discord's pictures of the bot and the applicant, or its default one
  const them = found.find((m) => m.author.id === row.user_id)?.author, me = found.find((m) => m.author.id === bot)?.author;
  const name = (await namesOf(env, [row.user_id])).get(row.user_id)!;
  const closed = messages.findLast((m) => m.event)?.event === 'closed';
  return named(env, who.member, { name, typing: await typingTag(env, row.user_id), faces: { me: face(bot, me?.avatar), them: face(row.user_id, them?.avatar) }, decision: row.decision, can: can(who)(permission.server), closed, messages });
}

/** Sends the applicant a question in their DMs, as the bot. */
async function ask(env: Env, who: Asker, id: string, text: unknown, reply?: unknown) {
  const typed = typeof text === 'string' ? text.trim().slice(0, 1500) : '';
  if (!typed) throw new Problem('Write a question first.');
  const row = await applicantOf(env, id);
  const question = (await linker(env, who.member, typed))(typed, 1500);
  const sent = await dm(env, row.user_id, { content: `${ASKED}\n${question}\n${REPLY}`, allowed_mentions: { parse: [] }, ...(isId(reply) && { message_reference: { message_id: reply, fail_if_not_exists: false } }) });
  if (!sent) throw new Problem('I couldn’t DM them. They may have DMs from server members turned off, or they left the server.');
  await env.DB.prepare('INSERT OR REPLACE INTO chat_questions (message_id, application_id, user_id, at) VALUES (?, ?, ?, ?)').bind(sent.id, id, who.member.user.id, Date.now()).run();
  const name = (await namesOf(env, [row.user_id])).get(row.user_id);
  return { text: 'Sent. Their answer shows up here.', log: { area: 'applications', feature: 'Applications', field: `Asked ${name} a question` } };
}

/** The note that closes the chat, with a summary of it and buttons to rate it. */
async function summary(env: Env, who: Asker, id: string) {
  const chat = await chatOf(env, who, id);
  // Since the chat was last opened again
  const part = chat.messages.slice(chat.messages.findLastIndex((m) => m.event) + 1);
  const staff = [...new Set([...part.filter((m) => m.by).map((m) => m.by!), who.member.user.username])];
  return {
    content: NOTES.closed, allowed_mentions: { parse: [] },
    embeds: [{ title: 'Chat summary', color: 0xfdf8ed, fields: [
      { name: 'Handled by', value: staff.join(', '), inline: true },
      { name: 'Questions', value: String(part.filter((m) => m.mine).length), inline: true },
      { name: 'Your replies', value: String(part.filter((m) => !m.mine).length), inline: true },
      ...(part.length ? [{ name: 'Started', value: `<t:${Math.floor(Date.parse(part[0].at) / 1000)}:f>`, inline: true }] : []),
    ], footer: { text: 'How was this chat? Your rating helps the team.' } }],
    components: [rateRow(id)],
  };
}

/** Closes the chat, opens it again, takes back a question or shows that staff are typing. */
async function talk(env: Env, who: Asker, what: 'close' | 'open' | 'unsend' | 'typing' | 'edit' | 'react', id: string, sent: Record<string, unknown>) {
  const message = sent.message;
  const row = await applicantOf(env, id);
  const channel = await dmOf(env, row.user_id);
  const name = (await namesOf(env, [row.user_id])).get(row.user_id);
  const log = (field: string) => ({ area: 'applications', feature: 'Applications', field });
  if (what === 'typing') {
    await discord(env, 'POST', `/channels/${channel}/typing`).catch(() => null);
    return { text: '', log: null };
  }
  const found = isId(message) ? await discord<Posted>(env, 'GET', `/channels/${channel}/messages/${message}`).catch(() => null) : null;
  // Only questions from the dashboard, never the bot's other DMs
  const question = found?.author.id === env.DISCORD_CLIENT_ID && asked(found.content ?? '');
  if (what === 'react') {
    if (!found || !reactions.includes(String(sent.emoji))) throw new Problem('That message is gone.');
    await discord(env, sent.on === false ? 'DELETE' : 'PUT', `/channels/${channel}/messages/${message}/reactions/${encodeURIComponent(String(sent.emoji))}/@me`);
    return { text: '', log: null };
  }
  if (what === 'edit') {
    const typed = typeof sent.text === 'string' ? sent.text.trim().slice(0, 1500) : '';
    if (!question) throw new Problem('That question is already gone.');
    if (!typed) throw new Problem('Write a question first, or take it back.');
    const text = (await linker(env, who.member, typed))(typed, 1500);
    await discord(env, 'PATCH', `/channels/${channel}/messages/${message}`, { content: `${ASKED}\n${text}\n${REPLY}`, allowed_mentions: { parse: [] } });
    return { text: 'Changed. They see the new text.', log: log(`Changed a question to ${name}`) };
  }
  if (what === 'unsend') {
    if (!question) throw new Problem('That question is already gone.');
    await discord(env, 'DELETE', `/channels/${channel}/messages/${message}`);
    return { text: 'Taken back. They no longer see it.', log: log(`Took back a question to ${name}`) };
  }
  const told = await dm(env, row.user_id, what === 'close' ? await summary(env, who, id) : { content: NOTES.opened, allowed_mentions: { parse: [] } });
  if (told && what === 'close') await env.DB.prepare('INSERT OR REPLACE INTO chat_closes (message_id, application_id, closed_by, at) VALUES (?, ?, ?, ?)').bind(told.id, id, who.member.user.id, Date.now()).run();
  if (!told) throw new Problem('I couldn’t DM them. They may have DMs from server members turned off, or they left the server.');
  return what === 'close' ? { text: 'Closed. They were told in their DMs.', log: log(`Closed the chat with ${name}`) } : { text: 'Open again. They were told in their DMs.', log: log(`Opened the chat with ${name} again`) };
}

/** The bot's answers are written for Discord. This is what they say. */
function read(answer: unknown, names: Map<string, string>) {
  const said: string[] = [];
  JSON.stringify(answer, (key, value) => { if (key === 'content') said.push(value); return value; });
  return said.join('\n')
    .replace(/<(?:@&?)(\d+)>/g, (_, id) => names.get(id) ?? 'this person')
    .replace(/<t:(\d+)(?::\w)?>/g, (_, at) => `${new Date(at * 1000).toISOString().slice(0, 16).replace('T', ' ')} UTC`)
    .replace(/<a?:\w+:\d+> ?/g, '').replace(/^(#+|-#|>) /gm, '').replace(/\*\*|`/g, '').replace(/\\(.)/g, '$1')
    .split('\n').map((l) => l.trim()).filter(Boolean).join(' ');
}

const needs = { scan: 0n, approve: permission.server | permission.roles, deny: permission.server, remove: permission.server, ask: permission.server, close: permission.server, open: permission.server, unsend: permission.server, typing: permission.server, edit: permission.server, react: permission.server, allowEdit: 0n, denyEdit: 0n, warn: permission.timeout, timeout: permission.timeout, untimeout: permission.timeout, kick: permission.kick, ban: permission.ban, unban: permission.ban, forget: permission.server, give: permission.roles, take: permission.roles, fire: permission.server | permission.roles,
  // Depends on the case or the settings, so decide() and decideLeave() check it
  appeal: 0n, leave: 0n };
const isId = (value: unknown): value is string => typeof value === 'string' && /^\d{15,21}$/.test(value);

/** Deletes an application with its answers, so the person can apply again from the start. Someone who was accepted loses the role they got with it. */
async function remove(env: Env, who: Asker, id: string, names: Map<string, string>) {
  const row = await env.DB.prepare('SELECT user_id, decision, role_id FROM applications WHERE id = ?').bind(id).first<{ user_id: string; decision: string | null; role_id: string | null }>();
  const post = await postOf(env, id);
  const { user_id: user, decision, role_id } = row!;
  const { username } = await discord<User>(env, 'GET', `/users/${user}`).catch(() => ({ username: `User ${user}` }));
  names.set(user, username);
  const problems: string[] = [];
  // A role that was deleted in Discord is gone from everyone already
  const role = decision === 'approved' && who.guild.roles.find((r) => r.id === role_id);
  if (role) {
    if (!givable(who).includes(role.id)) throw new Problem(`They have ${role.name} from this application, and you can’t take that role. You need Manage Roles in Discord, and your own highest role has to be above it.`);
    await takeRole(env, user, role.id, `Application removed by ${who.member.user.username}`).catch((error) => {
      // 404: they already left the server
      if (error instanceof DiscordError && error.status === 404) return;
      console.error(error);
      throw new Problem(`I couldn’t take ${role.name} from ${username}, so I changed nothing. I need the Manage Roles permission, and my own role must be above that role.`);
    });
  } else if (decision === 'approved' && !role_id) problems.push('I don’t know which role they got, so take it away under Members.');
  // Approving also gave the staff role
  const staff = decision === 'approved' && who.guild.roles.find((r) => r.id !== role_id && r.name.trim().toLowerCase() === STAFF_ROLE.toLowerCase());
  if (staff) await takeRole(env, user, staff.id, `Application removed by ${who.member.user.username}`).catch((error) => { if (!(error instanceof DiscordError && error.status === 404)) problems.push(`I couldn’t take ${staff.name} from ${username}. Please take it by hand.`); });
  await env.DB.batch(['applications WHERE id', 'chat_questions WHERE application_id', 'chat_closes WHERE application_id'].map((from) => env.DB.prepare(`DELETE FROM ${from} = ?`).bind(id)));
  await env.DB.prepare('DELETE FROM bot_state WHERE key = ?').bind(`review:${id}`).run();

  if (post) await discord(env, 'DELETE', `/channels/${post.channel}/messages/${post.id}`).catch((error) => { console.error('removed application', error); problems.push('I couldn’t delete the message with the answers in the staff channel.'); });
  else problems.push('I didn’t find the answers in the staff channel, so delete them there if they still exist.');
  // Whoever heard no already knows where they stand
  if (!decision || decision === 'approved') {
    const told = await dm(env, user, message(card('apply', 'Your staff application was removed', `${role ? `You no longer have the role **${role.name}**. ` : ''}If you want to be on the **Automata Devs** staff team, please apply again.`, [applyButton(env)]))).catch(() => null);
    if (!told) problems.push(`I couldn’t DM ${username}, so please tell them yourself.`);
  }
  return { text: [`Removed the application of ${username}.${role ? ` They no longer have ${role.name}.` : ''} They can apply again.`, ...problems].join(' '), log: { area: 'applications', feature: 'Applications', field: `Removed the one of ${username}` } };
}

/** How many open applications one scan reads. Each one is a call to the AI. */
const SCAN = 5;
const verdicts = { good: 'Good enough', poor: 'Not good enough', unsure: 'Unsure' } as const;

/** Lets the AI read the open applications that are waiting, oldest first. It only recommends: nothing is decided. */
async function scan(env: Env) {
  const settings = await readSettings(env);
  if (!settings.applications.ai) throw new Problem('The AI review is switched off in the settings of the bot.');
  const { results } = await env.DB.prepare('SELECT id, user_id FROM applications WHERE decision IS NULL ORDER BY created_at, rowid LIMIT ?').bind(SCAN + 1).all<{ id: string; user_id: string }>();
  const open = results.slice(0, SCAN);
  if (!open.length) return { text: 'There are no open applications.', log: null, scans: [] };
  const names = await namesOf(env, open.map((a) => a.user_id));
  const scans = [];
  for (const row of open) {
    const post = await postOf(env, row.id).catch(() => null);
    const fields = post?.embeds[0].fields ?? [];
    const role = fields.find((f) => f.name === 'Role')?.value ?? 'a staff role';
    const review = fields.length ? await judged(env, role, fields) : { verdict: 'unsure' as const, summary: 'The answers aren’t in the staff channel anymore, or the bot can’t read that channel.' };
    scans.push({ id: row.id, name: names.get(row.user_id)!, role, verdict: review.verdict, said: verdicts[review.verdict], summary: review.summary });
  }
  const left = results.length > SCAN ? ' There are more open applications. A scan reads the 5 oldest ones that are still open.' : '';
  return { text: `Scanned ${scans.length === 1 ? '1 open application' : `${scans.length} open applications`}.${left}`, log: { area: 'applications', feature: 'Applications', field: `Scanned ${scans.length} with the AI` }, scans };
}

/** Checks and does one thing. The answer is a sentence, and what to write in the log. */
export async function perform(env: Env, who: Asker, sent: Record<string, unknown>, areas: string[]): Promise<{ text: string; log: { area: string; feature: string; field: string } | null; scans?: { id: string; name: string; role: string; verdict: string; said: string; summary: string }[] } | { error: string; status?: number }> {
  const { guild, member: me } = who;
  const what = sent.do as Action['do'];
  if (!Object.hasOwn(needs, String(what))) return { error: 'I don’t know that action.' };
  const area = ['scan', 'approve', 'deny', 'remove', 'ask', 'close', 'open', 'unsend', 'typing', 'edit', 'react', 'allowEdit', 'denyEdit'].includes(what) ? 'applications' : what === 'appeal' ? 'appeals' : what === 'leave' ? 'leave' : 'members';
  if (!areas.includes(area)) return { error: 'access', status: 403 };
  if (!can(who)(needs[what])) return { error: 'Your roles in Discord don’t allow this.', status: 403 };
  const longest = area !== 'members' || what === 'fire' ? 1000 : 400;
  const typed = typeof sent.reason === 'string' ? sent.reason.trim().slice(0, longest) : '';
  const role = sent.role === undefined ? undefined : guild.roles.find((r) => r.id === sent.role);
  const names = new Map(guild.roles.map((r) => [r.id, r.name]));
  names.set(me.user.id, me.user.username);

  try {
    await loadEmojis(env);
    const reason = (await linker(env, me, typed))(typed, longest) || undefined;
    if (sent.role !== undefined && !(role && givable(who).includes(role.id))) throw new Problem('You can’t give or take that role. It has to be below your own highest role.');

    if (what === 'scan') return await scan(env);
    if (what === 'remove') return await remove(env, who, String(sent.application), names);
    if (what === 'allowEdit' || what === 'denyEdit') {
      const allow = what === 'allowEdit';
      const done = await settleEdit(env, String(sent.application), allow);
      const name = (await namesOf(env, [done.user])).get(done.user) ?? 'someone';
      return { text: `${allow ? 'Allowed' : 'Declined'} their request to edit.${done.told ? ' They were told in their DMs.' : ' I couldn’t DM them, so tell them yourself.'}`, log: { area, feature: 'Applications', field: `${allow ? 'Allowed' : 'Declined'} an edit of ${name}` } };
    }
    if (what === 'ask') {
      if ((await chatOf(env, who, String(sent.application))).closed) throw new Problem('This chat is closed. Open it again first.');
      return await ask(env, who, String(sent.application), sent.text, sent.reply);
    }
    if (what === 'close' || what === 'open' || what === 'unsend' || what === 'typing' || what === 'edit' || what === 'react') return await talk(env, who, what, String(sent.application), sent);
    if (what === 'approve' || what === 'deny') {
      const id = String(sent.application);
      if (what === 'approve') {
        if (!role) throw new Problem('Choose a role first.');
        const why = await cannotGive(env, role);
        if (why) throw new Problem(`I can’t give ${role.name}, because ${why}.`);
      }
      const post = await postOf(env, id);
      const done = await settle(env, id, { status: what === 'approve' ? 'approved' : sent.again === false ? 'blacklisted' : 'denied', role, reason, by: me.user });
      if (!done) throw new Problem('Someone already decided on this application.');
      const applicant = post?.embeds[0].title;
      const user = post?.embeds[0].description?.replace('User ID: ', '');
      if (user && applicant) names.set(user, applicant);
      const problems = await done.finish();
      await closeReview(env, id, `${what === 'approve' ? 'Approved' : 'Denied'} by ${me.user.username}.`).catch((error) => console.error('review dm', error));
      // The buttons in the staff channel go, like after a decision there
      if (post) await edit(env, post.channel, post.id, { ...done.message, embeds: post.embeds }).catch((error) => { console.error('decided message', error); problems.push('I couldn’t update the message in the staff channel.'); });
      return { text: [what === 'approve' ? `Approved as ${role!.name}.` : sent.again === false ? 'Denied, and they can’t apply again.' : 'Denied.', ...problems.map((p) => read({ content: p }, names))].join(' '), log: { area, feature: 'Applications', field: `${what === 'approve' ? 'Approved' : 'Denied'} ${applicant ?? 'someone'}` } };
    }

    if (what === 'appeal') {
      const done = await decide(env, await readSettings(env), me.user, can(who), Number(sent.appeal), sent.accept === true, reason);
      const name = (await namesOf(env, [done.user])).get(done.user)!;
      return { text: read({ content: done.text }, names.set(done.user, name)), log: { area, feature: 'Appeals', field: `${sent.accept === true ? 'Accepted' : 'Denied'} the one of ${name}` } };
    }

    if (what === 'leave') {
      const done = await decideLeave(env, who, Number(sent.leave), sent.approve === true, reason);
      const name = (await namesOf(env, [done.user])).get(done.user)!;
      return { text: read({ content: done.text }, names.set(done.user, name)), log: { area, feature: 'Leave', field: `${sent.approve === true ? 'Approved' : 'Denied'} the request of ${name}` } };
    }

    if (!isId(sent.user)) throw new Problem('Choose a member first, or check the user ID.');
    const id = sent.user;
    const target = await memberOf(env, id).catch((error) => { if (error.status === 404) return null; throw error; });
    // These also work for someone who already left
    if (!target && !['ban', 'unban', 'forget'].includes(what)) throw new Problem('They aren’t in the server anymore.');
    const user = target?.user ?? await discord<User>(env, 'GET', `/users/${id}`).catch((error) => { if (error.status === 404) throw new Problem('Discord doesn’t know anyone with this user ID.'); throw error; });
    names.set(user.id, user.username);

    if (what === 'forget') {
      const work: Promise<unknown>[] = [];
      const gone = await forget({ env, settings: await readSettings(env), user: me.user, later: (w) => work.push(w) }, user.id, Number(sent.case));
      if (!gone) throw new Problem('This case no longer exists.');
      await Promise.all(work);
      return { text: `Deleted case ${gone.id} of ${user.username}.`, log: { area, feature: 'Members', field: `Deleted case ${gone.id} of ${user.username}` } };
    }

    if (what === 'give' || what === 'take') {
      if (!role) throw new Problem('Choose a role first.');
      const why = await cannotGive(env, role);
      if (why) throw new Problem(`I can’t change ${role.name}, because ${why}.`);
      await (what === 'give' ? giveRole : takeRole)(env, user.id, role.id, `Dashboard: ${me.user.username}`);
      return { text: what === 'give' ? `${user.username} now has ${role.name}.` : `${user.username} no longer has ${role.name}.`, log: { area, feature: 'Members', field: `${what === 'give' ? 'Gave' : 'Took'} ${role.name}, ${user.username}` } };
    }

    // The bot's own commands do the rest, so both follow the same rules
    if (target && user.id !== me.user.id && !below(who, rank(guild, target.roles))) throw new Problem('Their highest role is as high as yours or higher.');
    const use = {
      env, settings: await readSettings(env), user: me.user, member: me, event: { id: crypto.randomUUID() }, args: [], channel: '', can: can(who), later: () => {},
      picked: { users: { [user.id]: user }, members: target ? { [user.id]: { ...target, permissions: String(powers(guild, user.id, target.roles)) } } : {}, roles: role && { [role.id]: role } },
      values: { user: user.id, role: role?.id, reason, can_apply_again: sent.again !== false },
    } as unknown as Use;
    const minutes = Number(sent.minutes), wipe = Number(sent.wipe ?? 0);
    const lasts = (max: number) => Number.isInteger(minutes) && minutes >= 1 && minutes <= max;
    if (what === 'timeout' && !lasts(40320)) throw new Problem('A timeout lasts from 1 minute to 28 days.');
    const ends = what === 'timeout' || (what === 'ban' && sent.minutes !== undefined);
    if (what === 'ban' && ends && !lasts(525600)) throw new Problem('A ban lasts from 1 minute to 1 year, or for good.');
    if (what === 'ban' && ![0, 1, 24, 168].includes(wipe)) throw new Problem('Choose which messages to delete.');
    if (what === 'warn' && !reason) throw new Problem('Write why you warn them. They read it.');
    const answer = what === 'fire' ? await fire(use) : await act(use, what, user.id, reason ?? null, ends ? minutes * 60e3 : undefined, wipe);
    const done = what === 'fire' ? 'Removed from staff:' : did[what];
    return { text: read(answer, names), log: { area, feature: 'Members', field: `${done} ${user.username}` } };
  } catch (error) {
    return { error: sentence(error) };
  }
}

/** Counts a visit. Only the number of the day is kept, nothing about who. */
export async function countVisit(env: Env) {
  await ready(env);
  await env.DB.prepare('INSERT INTO stats (day, visits) VALUES (?, 1) ON CONFLICT (day) DO UPDATE SET visits = visits + 1').bind(day(Date.now())).run();
}

/** Every 15 minutes: how many members there are today, and the most that were online. */
export async function countMembers(env: Env) {
  await ready(env);
  const { approximate_member_count: all = 0, approximate_presence_count: online = 0 } = await guildOf(env, true);
  await env.DB.prepare('INSERT INTO stats (day, members, online) VALUES (?1, ?2, ?3) ON CONFLICT (day) DO UPDATE SET members = ?2, online = max(coalesce(online, 0), ?3)').bind(day(Date.now()), all, online).run();
}

const LENGTH = 90;
export async function analytics(env: Env, who: Asker): Promise<Analytics> {
  const now = Date.now();
  const from = day(now - (LENGTH - 1) * DAY);
  const count = async (sql: string) => Object.fromEntries((await env.DB.prepare(sql).all<{ name: string; n: number }>()).results.map(({ name, n }) => [name, n]));
  const [people, stats, first, applied, decisions, cases, tickets] = await Promise.all([
    // The other numbers still work when Discord doesn't show who is in the server
    everyone(env).catch((error) => { console.error('analytics', error); return null; }),
    env.DB.prepare('SELECT day, members, visits FROM stats WHERE day >= ?').bind(from).all<{ day: string; members: number | null; visits: number }>(),
    env.DB.prepare('SELECT min(day) AS day FROM stats').first<{ day: string | null }>(),
    count(`SELECT date(created_at) AS name, count(*) AS n FROM applications WHERE created_at >= '${from}' GROUP BY 1`),
    count("SELECT coalesce(decision, 'open') AS name, count(*) AS n FROM applications GROUP BY 1"),
    count(`SELECT kind AS name, count(*) AS n FROM cases WHERE at > ${now - 30 * DAY} GROUP BY 1`),
    count('SELECT status AS name, count(*) AS n FROM tickets GROUP BY 1'),
  ]);
  const joined = Object.groupBy(people?.filter((m) => !m.user.bot) ?? [], (m) => m.joined_at.slice(0, 10));
  const saved = new Map(stats.results.map((s) => [s.day, s]));
  return {
    members: who.guild.approximate_member_count ?? 0, online: who.guild.approximate_presence_count ?? 0, staff: people && people.filter((m) => isStaff(who, m)).length,
    since: first?.day ?? null, decisions, cases, tickets,
    days: Array.from({ length: LENGTH }, (_, i) => day(now - (LENGTH - 1 - i) * DAY)).map((d) => ({ day: d, members: saved.get(d)?.members ?? null, visits: saved.get(d)?.visits ?? 0, joined: joined[d]?.length ?? 0, applied: applied[d] ?? 0 })),
  };
}


/** One group on the About page: a role and the staff whose highest role it is. */
export type Shown = { role: string; people: { id: string; name: string; username: string; picture: string; roles: string[]; pronouns?: string; messages?: true; rating?: number; ratings?: number }[] };
export const TEAM_CACHE = 'https://team.cache/v7';
/** Headings that are the whole team, not a job, so they are not a group on the page. */
const quiet = new Set(['automata staff', 'automata team']);

/**
 * Who is on the team, for the About page: staff as "Who gets in" names them, under their highest team role, such as Moderator or Developer.
 * A team role is one that only staff have and that sits above every role other members have, so level, ping and supporter roles stay out.
 * The general staff roles from "Who gets in" are only a heading for staff who have no other team role.
 * Only a name and a picture, unless they saved a display name or pronouns, and nothing staff didn't already show the whole server. Someone can leave themselves off the list. The Worker keeps this for ten minutes, so Discord is asked a few times an hour at most. Browsers ask again each time, so a saved setting shows up on the next visit.
 */
export async function team(env: Env, ctx: { waitUntil(promise: Promise<unknown>): void }): Promise<Response> {
  const cache = (caches as unknown as { default: Cache }).default;
  const kept = await cache.match(TEAM_CACHE);
  if (kept) return kept;
  await ready(env);
  const [guild, { access }, people, saved, marks] = await Promise.all([
    guildOf(env),
    readStored(env, [accessFeature] as never),
    everyone(env),
    env.DB.prepare('SELECT user_id, display, pronouns, listed, messages FROM user_settings').all<{ user_id: string; display: string; pronouns: string; listed: number; messages: number }>().catch((error) => { console.error('user settings', error); return { results: [] }; }),
    env.DB.prepare('SELECT id, AVG(rating) AS rating, COUNT(*) AS ratings FROM (SELECT closed_by AS id, rating FROM chat_closes WHERE rating IS NOT NULL UNION ALL SELECT claimed_by AS id, rating FROM tickets WHERE rating IS NOT NULL AND claimed_by <> user_id) GROUP BY id').all<{ id: string; rating: number; ratings: number }>().catch((error) => { console.error('staff ratings', error); return { results: [] }; }),
  ]);
  const chosen = new Map(saved.results.map((row) => [row.user_id, row]));
  const scored = new Map(marks.results.map((row) => [row.id, row]));
  const staffRoles = access.staff as string[];
  const byId = new Map(guild.roles.map((r) => [r.id, r]));
  const roles = (m: Member) => m.roles.map((id) => byId.get(id)!).filter((r) => r && !r.managed && r.id !== guild.id);
  // The owner runs the place, also without a staff role.
  const staff = people.filter((p) => p.user.id === guild.owner_id || onTeam(guild, staffRoles, p));
  const others = people.filter((p) => !p.user.bot && !staff.includes(p));
  const floor = Math.max(-1, ...others.flatMap((m) => roles(m).map((r) => r.position)));
  const groups = new Map<string, Shown & { position: number }>();
  for (const m of staff) {
    const choice = chosen.get(m.user.id);
    if (choice?.listed === 0) continue;
    const mine = roles(m).filter((r) => r.position > floor && !quiet.has(r.name.trim().toLowerCase())).sort((a, b) => b.position - a.position);
    // Only their highest team role, so everyone shows once. The general staff role is not a heading.
    const role = mine.find((r) => !staffRoles.includes(r.id));
    if (!role) continue;
    const group = groups.get(role.id) ?? { role: role.name, position: role.position, people: [] };
    const mark = scored.get(m.user.id);
    group.people.push({
      id: m.user.id,
      name: choice?.display || m.user.global_name || m.user.username,
      username: m.user.username,
      picture: `/mentions/picture/${m.user.id}/${m.user.avatar ?? Number((BigInt(m.user.id) >> 22n) % 6n)}`,
      roles: mine.map((r) => r.name),
      ...(choice?.pronouns && { pronouns: choice.pronouns }),
      ...(choice?.messages === 1 && { messages: true as const }),
      ...(mark && { rating: Math.round(mark.rating * 10) / 10, ratings: mark.ratings }),
    });
    groups.set(role.id, group);
  }
  const shown: Shown[] = [...groups.values()].sort((a, b) => b.position - a.position).map(({ role, people }) => ({ role, people: people.sort((a, b) => a.name.localeCompare(b.name)) }));
  const answer = Response.json(shown, { headers: { 'cache-control': 'public, max-age=0, must-revalidate' } });
  ctx.waitUntil(cache.put(TEAM_CACHE, answer.clone()));
  return answer;
}
