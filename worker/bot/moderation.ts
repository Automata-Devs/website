import type { IconName } from '../../src/lib/icons.ts';
import type { Settings } from '../../src/lib/settings.ts';
import { site } from '../../src/lib/site.ts';
import { audit } from '../audit.ts';
import { discord, DiscordError, guildOf, memberOf, namesOf, permission, rank, staff, type Channel } from '../discord.ts';
import type { Env } from '../env.ts';
import { whoIs } from './leave.ts';
import type { Entry } from './log.ts';
import { dm, plan, post, Problem, slow, whisper, type Command, type Part, type Use } from './kit.ts';
import { watchStaff } from './security.ts';
import { because, born, button, card, cut, duration, DURATION, emoji, icon, line, linkButton, message, plain, quote, row, text, when, type Component } from './ui.ts';

export type Kind = 'warn' | 'timeout' | 'untimeout' | 'kick' | 'ban' | 'unban';
/** A ban that was found later can have an empty moderator_id and 0 as its time, when Discord no longer knows them. */
export type Case = { id: number; user_id: string; kind: Kind; reason: string | null; moderator_id: string; until: number | null; at: number };
const said: Record<Kind, string> = { warn: 'warned', timeout: 'timed out', untimeout: 'no longer timed out', kick: 'kicked', ban: 'banned', unban: 'unbanned' };
/** For the audit log, with a name behind it. */
export const did: Record<Kind, string> = { warn: 'Warned', timeout: 'Timed out', untimeout: 'Ended the timeout of', kick: 'Kicked', ban: 'Banned', unban: 'Unbanned' };
const looks: Record<Kind, IconName> = { warn: 'error', timeout: 'clock', untimeout: 'check', kick: 'logout', ban: 'blocked', unban: 'check' };
/** What the member reads about it. The bot can't reach someone who isn't in the server, so an unban has none. */
const news: Record<Exclude<Kind, 'unban'>, [title: string, text: string]> = {
  warn: ['You got a warning', 'Staff of **Automata Devs** warned you. Please keep to the rules.'],
  timeout: ['You’re in a timeout', 'You can’t write or talk in **Automata Devs** for a while.'],
  untimeout: ['Your timeout is over', 'You can write and talk in **Automata Devs** again.'],
  kick: ['You were kicked', 'You’re no longer in the **Automata Devs** server.'],
  ban: ['You were banned', 'You’re no longer in the **Automata Devs** server, and you can’t come back while the ban lasts.'],
};
const MONTH = 30 * 86400e3;
const reasonOption = { type: 3, name: 'reason', description: 'Why? The member can see this', max_length: 400 };
const userOption = { type: 6, name: 'user', description: 'Who?', required: true };

/** What happened, when and who did it. */
export const byline = (c: Pick<Case, 'kind' | 'until' | 'at' | 'moderator_id'>) => `${icon(looks[c.kind])}${said[c.kind][0].toUpperCase()}${said[c.kind].slice(1)}${c.until ? ` until ${when(c.until, 'f')}` : ''}  ·  ${c.at ? when(c.at) : 'some time ago'} by ${c.moderator_id ? `<@${c.moderator_id}>` : 'someone Discord no longer knows'}`;
const appealed: Record<string, string> = { open: '  ·  appeal open', accepted: '  ·  **taken back after an appeal**', denied: '  ·  appeal denied' };
const caseText = (c: Case & { appeal: string | null }) => `**#${c.id}**  ${byline(c)}${appealed[c.appeal ?? ''] ?? ''}${c.reason ? `\n${quote(cut(c.reason, 200))}` : ''}`;

/** Saves a case and shows it to staff. */
export async function record(env: Env, s: Settings, c: Omit<Case, 'id' | 'at'>): Promise<Case> {
  const saved = (await env.DB.prepare('INSERT INTO cases (user_id, kind, reason, moderator_id, until, at) VALUES (?, ?, ?, ?, ?, ?) RETURNING *').bind(c.user_id, c.kind, c.reason, c.moderator_id, c.until, Date.now()).first<Case>())!;
  if (s.moderation.channel) await post(env, s.moderation.channel, message(card(looks[c.kind], `Case ${saved.id}`, `<@${c.user_id}> was **${said[c.kind]}** by <@${c.moderator_id}>${c.until ? ` until ${when(c.until, 'f')}` : ''}${c.reason ? `\n${quote(c.reason)}` : ''}\n-# ${c.user_id}`))).catch((error) => console.error('case channel', error));
  return saved;
}

/** Tells the member, if the settings say so. `by` is a name and not a mention, because Discord shows no names of a server someone isn't in anymore. */
export async function tell({ env, settings, picked }: Pick<Use, 'env' | 'settings' | 'picked'>, kind: Exclude<Kind, 'unban'>, target: string, reason: string | null, until: number | null, by: string) {
  if (!settings.moderation.dm || picked.users?.[target]?.bot) return null;
  const [title, about] = news[kind];
  const ends = until ? `${when(until, 'f')} (${when(until)})` : kind === 'ban' && 'Never';
  return dm(env, target, message(card(looks[kind], title, about, [
    line(),
    text(`-# By\n${plain(by)}`),
    ...(ends ? [text(`-# Ends\n${ends}`)] : []),
    ...because(reason),
    ...(kind === 'untimeout' ? [] : [row(linkButton(`${env.ORIGIN}/appeals`, 'Appeal', 'gavel'),
      // The rules are a channel, which only members can open
      ...(kind === 'warn' || kind === 'timeout' ? [linkButton(site.rules, 'Read the rules', 'shield')] : []))]),
  ]))).catch(() => null);
}

/** Whether this person may act on that member, and whether the bot can. */
async function allowed(use: Use, target: string) {
  const { env } = use;
  if (target === use.user.id) throw new Problem('You can’t do that to yourself.');
  if (target === env.DISCORD_CLIENT_ID) throw new Problem('I’d rather not.');
  const member = use.picked.members?.[target];
  const [guild, me] = await Promise.all([guildOf(env), memberOf(env, env.DISCORD_CLIENT_ID)]);
  if (target === guild.owner_id) throw new Problem('That’s the owner of the server.');
  if (!member) return undefined;
  const theirs = rank(guild, member.roles);
  if (use.user.id !== guild.owner_id && rank(guild, use.member.roles) <= theirs) throw new Problem('Their highest role is as high as yours or higher.');
  return { outranked: rank(guild, me.roles) <= theirs, admin: !!(BigInt(member.permissions ?? 0) & permission.admin) };
}

/** Warns, times out, kicks or bans someone. The answer is what the person who did it reads. */
export async function act(use: Use, kind: Kind, target: string, reason: string | null, length?: number, wipe = 0): Promise<Component> {
  const { env, settings } = use;
  const found = kind === 'unban' ? undefined : await allowed(use, target);
  if (!found && !['ban', 'unban'].includes(kind)) throw new Problem('They aren’t in this server.');
  if (found?.outranked && kind !== 'warn') throw new Problem('Their highest role is above mine. Move my role up in Server Settings, Roles.');
  if (found?.admin && kind === 'timeout') throw new Problem('Discord doesn’t allow a timeout for administrators.');
  const until = length ? Date.now() + length : null;
  const base = `/guilds/${env.GUILD_ID}`;
  const note = `${use.user.username}: ${reason ?? 'no reason'}`;

  // Before a kick or ban, because afterwards the bot can't reach them anymore
  const told = found && kind !== 'unban' ? await tell(use, kind, target, reason, until, use.user.username) : null;
  try {
    if (kind === 'timeout' || kind === 'untimeout') await discord(env, 'PATCH', `${base}/members/${target}`, { communication_disabled_until: until && new Date(until).toISOString() }, note);
    if (kind === 'kick') await discord(env, 'DELETE', `${base}/members/${target}`, undefined, note);
    if (kind === 'ban') await discord(env, 'PUT', `${base}/bans/${target}`, { delete_message_seconds: wipe * 3600 }, note);
    if (kind === 'unban') await discord(env, 'DELETE', `${base}/bans/${target}`, undefined, note);
  } catch (error) {
    // It didn't happen, so take the message back
    if (told) await discord(env, 'DELETE', `/channels/${told.channel_id}/messages/${told.id}`).catch(() => {});
    if (kind === 'unban' && error instanceof DiscordError && error.status === 404) throw new Problem('They aren’t banned.');
    throw error;
  }
  // A new ban or an unban replaces the planned end of an older ban
  if (kind === 'ban' || kind === 'unban') await env.DB.prepare("DELETE FROM jobs WHERE kind = 'unban' AND user_id = ?").bind(target).run();
  if (kind === 'ban' && until) await plan(env, 'unban', until, {}, target);

  const saved = await record(env, settings, { user_id: target, kind, reason, moderator_id: use.user.id, until });
  if (kind === 'kick' || kind === 'ban') await watchStaff(env, settings, use.user.id).catch((error) => console.error('security', error));
  const more = kind === 'warn' ? await escalate(use, target, found!.outranked || found!.admin) : '';
  const silent = settings.moderation.dm && found && !told && kind !== 'untimeout' ? '\n-# I couldn’t DM them.' : '';
  return card(looks[kind], `Case ${saved.id}`, `<@${target}> is **${said[kind]}**${until ? ` until ${when(until, 'f')}` : ''}.${more}${silent}`);
}

/** Deletes a case with its appeal, and tells staff. Needs the Manage Server permission. */
export async function forget({ env, settings, user, later }: Pick<Use, 'env' | 'settings' | 'user' | 'later'>, target: string, id: number) {
  const gone = await env.DB.prepare('DELETE FROM cases WHERE id = ? AND user_id = ? RETURNING *').bind(id, target).first<Case>();
  if (!gone) return null;
  await env.DB.prepare('DELETE FROM appeals WHERE case_id = ?').bind(gone.id).run();
  if (settings.moderation.channel) later(post(env, settings.moderation.channel, message(card('trash', `Case ${gone.id} was deleted`, `<@${user.id}> deleted it. <@${target}> was ${said[gone.kind]}${gone.reason ? ` for: ${plain(gone.reason)}` : ''}.`))).catch((error) => console.error(error)));
  return gone;
}

/** Enough warnings in 30 days become a timeout. */
async function escalate(use: Use, target: string, immune: boolean) {
  const { env, settings: { moderation }, settings } = use;
  const { n } = (await env.DB.prepare("SELECT COUNT(*) AS n FROM cases WHERE user_id = ? AND kind = 'warn' AND at > ? AND id NOT IN (SELECT case_id FROM appeals WHERE status = 'accepted')").bind(target, Date.now() - MONTH).first<{ n: number }>())!;
  const count = `\nThat’s warning ${n} in 30 days.`;
  if (!moderation.warnings || n % moderation.warnings || immune) return count;
  const until = Date.now() + moderation.minutes * 60e3;
  try {
    await discord(env, 'PATCH', `/guilds/${env.GUILD_ID}/members/${target}`, { communication_disabled_until: new Date(until).toISOString() }, `${n} warnings`);
  } catch (error) {
    console.error('automatic timeout', error);
    return `${count} I couldn’t give the automatic timeout.`;
  }
  const reason = `${n} warnings in 30 days`;
  await tell(use, 'timeout', target, reason, until, 'Our bot, automatically');
  await record(env, settings, { user_id: target, kind: 'timeout', reason, moderator_id: env.DISCORD_CLIENT_ID, until });
  return `${count} They also got a timeout until ${when(until, 'f')}.`;
}

const PAGE = 5;
async function history(use: Use, target: string, page = 0): Promise<Component> {
  const { results } = await use.env.DB.prepare('SELECT *, (SELECT status FROM appeals WHERE case_id = cases.id) AS appeal FROM cases WHERE user_id = ? ORDER BY id DESC LIMIT ? OFFSET ?').bind(target, PAGE + 1, page * PAGE).all<Case & { appeal: string | null }>();
  if (!results.length && !page) return card('check', 'A clean record', `<@${target}> has no cases.`);
  const shown = results.slice(0, PAGE);
  return card('gavel', 'Cases', `<@${target}>  ·  page ${page + 1}`, [line(), text(shown.map(caseText).join('\n\n') || 'Nothing here.'),
    ...(use.can(permission.server) && shown.length ? [row({ type: 3, custom_id: `case-delete:${target}:${page}`, placeholder: 'Delete a case', options: shown.map((c) => ({ label: `Delete case ${c.id}`, value: String(c.id), description: cut(`${said[c.kind]}${c.reason ? `: ${c.reason}` : ''}`, 100), ...emoji('trash') })) })] : []),
    ...(page || results.length > PAGE ? [row(button(`cases:${target}:${page - 1}`, 'Newer', 'plain', 'back', !page), button(`cases:${target}:${page + 1}`, 'Older', 'plain', 'arrow', results.length <= PAGE))] : [])]);
}

const why = (use: Use) => (use.values.reason as string | undefined)?.trim() || null;
const who = (use: Use) => String(use.values.user);
function lengthOf(use: Use, max?: number) {
  const typed = use.values.length as string | undefined;
  if (!typed) return undefined;
  const ms = duration(typed, max);
  if (!ms) throw new Problem(`${DURATION}${max ? ' Discord allows at most 28 days.' : ''}`);
  return ms;
}

/** act() for a command, with a line in the audit log. */
async function command(use: Use, kind: Kind, length?: number, wipe?: number) {
  const answer = await act(use, kind, who(use), why(use), length, wipe);
  await audit(use.env, use.user, 'members', 'Members', `${did[kind]} ${use.picked.users?.[who(use)]?.username ?? `User ${who(use)}`}`);
  return answer;
}

/** The most messages Discord gives or deletes at once. */
const BATCH = 100;
/** Notes from Discord itself that nobody can delete, such as a new channel name or the start of a thread. */
const FIXED = [1, 2, 3, 4, 5, 21];
/** The newest messages in the channel that can be deleted, at most `amount` and all from `user` if given. */
async function deletable(use: Use, amount: number, user?: string) {
  // Discord refuses to delete messages of more than 14 days old together
  const oldest = Date.now() - 14 * 86400e3 + 60e3;
  const ids: string[] = [];
  let before = '';
  // shortcut: looks at the newest 1,000 messages, look further when someone's messages are missed in a busy channel
  for (let page = 0; page < 10 && ids.length < amount; page++) {
    const found = await discord<{ id: string; type: number; author: { id: string }; pinned: boolean }[]>(use.env, 'GET', `/channels/${use.channel}/messages?limit=${BATCH}${before}`);
    ids.push(...found.filter((m) => !m.pinned && !FIXED.includes(m.type) && (!user || m.author.id === user) && born(m.id) > oldest).map((m) => m.id));
    const last = found.at(-1);
    if (!last || found.length < BATCH || born(last.id) <= oldest) break;
    before = `&before=${last.id}`;
  }
  return ids.slice(0, amount);
}

const commands: Command[] = [
  { name: 'warn', description: 'Warn a member', needs: permission.timeout, options: [userOption, { ...reasonOption, required: true }], run: (use) => slow(use, () => command(use, 'warn')) },
  { name: 'timeout', description: 'Stop a member from chatting for a while', needs: permission.timeout,
    options: [userOption, { type: 3, name: 'length', description: 'Such as 30m, 2h or 7d. Leave empty to end their timeout' }, reasonOption],
    run: (use) => slow(use, async () => { const length = lengthOf(use, 28 * 86400e3); return command(use, length ? 'timeout' : 'untimeout', length); }) },
  { name: 'kick', description: 'Remove a member. They can come back', needs: permission.kick, options: [userOption, reasonOption], run: (use) => slow(use, () => command(use, 'kick')) },
  { name: 'ban', description: 'Ban someone, for good or for a while', needs: permission.ban,
    options: [userOption, { type: 3, name: 'length', description: 'Such as 7d. Leave empty for good' }, reasonOption,
      { type: 4, name: 'delete_messages', description: 'Also delete their messages', choices: [{ name: 'From the last hour', value: 1 }, { name: 'From the last day', value: 24 }, { name: 'From the last 7 days', value: 168 }] }],
    run: (use) => slow(use, async () => command(use, 'ban', lengthOf(use), Number(use.values.delete_messages ?? 0))) },
  { name: 'unban', description: 'Lift a ban', needs: permission.ban, options: [{ type: 6, name: 'user', description: 'Who? Paste their user ID', required: true }, reasonOption], run: (use) => slow(use, () => command(use, 'unban')) },
  { name: 'cases', description: 'See the cases of a member', needs: permission.timeout, options: [userOption], run: async (use) => whisper(await history(use, who(use))) },
  { name: 'Show cases', type: 2, needs: permission.timeout, run: async (use) => whisper(await history(use, use.event.data.target_id!)) },
  { name: 'purge', description: 'Delete the newest messages in this channel', needs: permission.messages,
    options: [{ type: 4, name: 'amount', description: 'How many messages to delete', required: true, min_value: 1, max_value: BATCH }, { type: 6, name: 'user', description: 'Only messages of this person' }],
    run: (use) => slow(use, async () => {
      const ids = await deletable(use, Number(use.values.amount), use.values.user as string | undefined);
      if (!ids.length) throw new Problem('There’s nothing I can delete. Pinned messages and messages of more than 14 days old stay.');
      const reason = `/purge by ${use.user.username}`;
      if (ids.length === 1) await discord(use.env, 'DELETE', `/channels/${use.channel}/messages/${ids[0]}`, undefined, reason);
      else await discord(use.env, 'POST', `/channels/${use.channel}/messages/bulk-delete`, { messages: ids }, reason);
      const count = `${ids.length} message${ids.length === 1 ? '' : 's'}`;
      await audit(use.env, use.user, 'bot', 'moderation', `Deleted ${count}${use.values.user ? ` of ${use.picked.users?.[who(use)]?.username ?? `User ${who(use)}`}` : ''} in <#${use.channel}>`);
      return card('trash', 'All clear', `I deleted ${count}${use.values.user ? ` of <@${who(use)}>` : ''}. Pinned messages and messages of more than 14 days old stay.`);
    }) },
  { name: 'slowmode', description: 'Limit how often members can write in this channel', needs: permission.channels,
    options: [{ type: 4, name: 'seconds', description: 'Time between messages. 0 switches it off', required: true, min_value: 0, max_value: 21600 }],
    run: (use) => slow(use, async () => {
      const seconds = Number(use.values.seconds);
      await discord(use.env, 'PATCH', `/channels/${use.channel}`, { rate_limit_per_user: seconds }, `/slowmode by ${use.user.username}`);
      await audit(use.env, use.user, 'bot', 'moderation', `Set slowmode in <#${use.channel}> to ${seconds ? `${seconds} s` : 'off'}`);
      return card('clock', seconds ? 'Slowmode is on' : 'Slowmode is off', seconds ? `Members can send one message every ${seconds} seconds here.` : 'Members can write as often as they like here.');
    }) },
  { name: 'lock', description: 'Stop members from writing in a channel', needs: permission.channels,
    options: [{ type: 7, name: 'channel', description: 'Which channel? This one if you leave it empty', channel_types: [0, 5] }, { ...reasonOption, description: 'Why? Everyone in the channel can see this' }],
    run: (use) => slow(use, () => lock(use, true)) },
  { name: 'unlock', description: 'Let members write in a locked channel again', needs: permission.channels,
    options: [{ type: 7, name: 'channel', description: 'Which channel? This one if you leave it empty', channel_types: [0, 5] }, { ...reasonOption, description: 'Why? Everyone in the channel can see this' }],
    run: (use) => slow(use, () => lock(use, false)) },
];

/** What members need to talk in a channel: reactions, messages, threads and polls. */
const TALK = [6, 11, 38, 35, 36, 49].reduce((all, bit) => all | (1n << BigInt(bit)), 0n);
const SEND = 1n << 11n, WRITE = SEND | (1n << 38n);
const keyOf = (channel: string) => `lock:${channel}`;

/** The channel to lock: the one they chose, or this one. A thread belongs to its parent. */
async function place(use: Use) {
  const id = String(use.values.channel ?? use.channel);
  const channel = await discord<Channel>(use.env, 'GET', `/channels/${id}`);
  if (channel.type === 0 || channel.type === 5) return channel;
  if ((channel.type === 11 || channel.type === 12) && channel.parent_id) return discord<Channel>(use.env, 'GET', `/channels/${channel.parent_id}`);
  throw new Problem('I can only lock a text channel or an announcement channel.');
}

/** What someone or a role had in the channel before the lock, by their id. */
type Before = Record<string, { type: number; allow: string; deny: string; had: boolean }>;

/** Gives back what the lock changed, and leaves every other permission as it is now. */
async function giveBack(env: Env, channel: Channel, before: Before, reason: string) {
  for (const [id, old] of Object.entries(before)) {
    const now = channel.permission_overwrites?.find((one) => one.id === id);
    // Someone took this role or person out of the channel meanwhile
    if (!now && old.had) continue;
    const allow = (BigInt(now?.allow ?? 0) & ~TALK) | (BigInt(old.allow) & TALK), deny = (BigInt(now?.deny ?? 0) & ~TALK) | (BigInt(old.deny) & TALK);
    const path = `/channels/${channel.id}/permissions/${id}`;
    if (!old.had && !allow && !deny) {
      if (now) await discord(env, 'DELETE', path, undefined, reason);
    } else await discord(env, 'PUT', path, { type: old.type, allow: String(allow), deny: String(deny) }, reason);
  }
}

async function lock(use: Use, shut: boolean): Promise<Component> {
  const { env, user } = use, channel = await place(use), key = keyOf(channel.id), everyone = env.GUILD_ID;
  const why = use.values.reason ? `\n${quote(String(use.values.reason))}` : '', reason = `/${shut ? 'lock' : 'unlock'} by ${user.username}`;
  const forget = () => env.DB.prepare('DELETE FROM bot_state WHERE key = ?').bind(key).run();
  // The answer is only for staff, so members read it in the channel itself
  const announce = (body: Component) => post(env, channel.id, message(body)).then(() => '', (error) => { console.error('lock', error); return '\n**I couldn’t post about it in the channel.**'; });
  if (!shut) {
    const saved = await env.DB.prepare('SELECT value FROM bot_state WHERE key = ?').bind(key).first<{ value: string }>();
    if (!saved) throw new Problem('This channel isn’t locked.');
    const value = JSON.parse(saved.value);
    // The first locks only kept what @everyone had
    await giveBack(env, channel, 'had' in value ? { [everyone]: { type: 0, ...value } } : value, reason);
    await forget();
    await audit(env, user, 'bot', 'moderation', `Unlocked <#${channel.id}>`);
    const missed = await announce(card('check', 'This channel is open again', why.trim()));
    return card('check', 'Channel unlocked', `Everyone can do the same in <#${channel.id}> as before the lock.${missed}`);
  }

  const { guild, access } = await whoIs(env, use.member), rules = channel.permission_overwrites ?? [];
  const isStaff = (id: string) => (access.staff.length ? access.staff.includes(id) : guild.roles.some((r) => r.id === id && !r.managed && r.id !== everyone && !!(BigInt(r.permissions) & staff)));
  const before: Before = {}, after: [id: string, allow: bigint, deny: bigint][] = [];
  const change = (id: string, type: number, to: (allow: bigint, deny: bigint) => [bigint, bigint]) => {
    const old = rules.find((one) => one.id === id), was = [BigInt(old?.allow ?? 0), BigInt(old?.deny ?? 0)] as const, [allow, deny] = to(...was);
    if (allow === was[0] && deny === was[1]) return;
    before[id] = { type, allow: String(was[0]), deny: String(was[1]), had: !!old };
    after.push([id, allow, deny]);
  };
  const keep = (allow: bigint, deny: bigint): [bigint, bigint] => [allow | (WRITE & ~deny), deny];
  // A block for @everyone also stops staff and the bot, unless the channel itself allows them
  change(env.DISCORD_CLIENT_ID, 1, keep);
  // Where members can't write anyway, staff may not either, so nobody gets more than they had
  const open = !(BigInt(rules.find((one) => one.id === everyone)?.deny ?? 0) & SEND) || rules.some((one) => one.type !== 1 && !isStaff(one.id) && !!(BigInt(one.allow) & SEND));
  if (open) for (const r of guild.roles) if (isStaff(r.id)) change(r.id, 0, keep);
  // A role that may write in this channel, such as the one for verified members, wins from the block
  for (const one of rules) if (one.type !== 1 && one.id !== everyone && !isStaff(one.id)) change(one.id, 0, (allow, deny) => [allow & ~TALK, deny]);
  change(everyone, 0, (allow, deny) => [allow & ~TALK, deny | TALK]);

  // Saved first, so unlock can put back exactly what was there
  const saved = await env.DB.prepare('INSERT INTO bot_state (key, value) VALUES (?, ?) ON CONFLICT DO NOTHING').bind(key, JSON.stringify(before)).run();
  if (!saved.meta.changes) throw new Problem('This channel is already locked. Use `/unlock` to open it.');
  const done: Before = {};
  try {
    for (const [id, allow, deny] of after) {
      await discord(env, 'PUT', `/channels/${channel.id}/permissions/${id}`, { type: before[id].type, allow: String(allow), deny: String(deny) }, reason).catch((error) => {
        // After a refusal nothing changed. After any other error it may have
        if (!(error instanceof DiscordError && error.status < 500)) done[id] = before[id];
        throw error;
      });
      done[id] = before[id];
    }
  } catch (error) {
    // Nothing stays half locked. When this fails too, /unlock can still do it
    await discord<Channel>(env, 'GET', `/channels/${channel.id}`).then((now) => giveBack(env, now, done, reason)).then(forget).catch((e) => console.error('lock', e));
    throw error;
  }
  await audit(env, user, 'bot', 'moderation', `Locked <#${channel.id}>`);
  const missed = await announce(card('lock', 'This channel is locked', `Members can’t write here for now.${why}`));
  return card('lock', 'Channel locked', `Members can’t write or react in <#${channel.id}>. Staff can still write if they could before, and so can people who have their own permission in this channel. Use \`/unlock\` to open it.${missed}`);
}

export const moderation: Part = {
  id: 'moderation', commands,
  actions: {
    cases: async (use) => (use.can(permission.timeout) ? { type: 7, data: message(await history(use, use.args[0], Math.max(0, Number(use.args[1]) || 0))) } : whisper(card('lock', 'Staff only'))),
    'case-delete': async (use) => {
      if (!use.can(permission.server)) return whisper(card('lock', 'You can’t delete cases', 'That needs the Manage Server permission.'));
      const [target, page] = use.args;
      const gone = await forget(use, target, Number(use.event.data.values![0]));
      if (gone) use.later(namesOf(use.env, [target]).then((names) => audit(use.env, use.user, 'members', 'Members', `Deleted case ${gone.id} of ${names.get(target)}`)));
      return { type: 7, data: message(await history(use, target, Number(page) || 0)) };
    },
  },
  events: {
    // What staff do with Discord's own buttons becomes a case too. The bot's own actions already are one
    GUILD_AUDIT_LOG_ENTRY_CREATE: async ({ env, settings }, e: Entry) => {
      if (!e.user_id || !e.target_id || e.user_id === env.DISCORD_CLIENT_ID) return;
      const timeout = e.action_type === 24 && e.changes?.find((c) => c.key === 'communication_disabled_until');
      const until = timeout && timeout.new_value ? Date.parse(String(timeout.new_value)) : null;
      const kind = timeout ? (until ? 'timeout' : 'untimeout') : ({ 20: 'kick', 22: 'ban', 23: 'unban' } as const)[e.action_type];
      if (!kind) return;
      if (kind === 'ban' || kind === 'unban') await env.DB.prepare("DELETE FROM jobs WHERE kind = 'unban' AND user_id = ?").bind(e.target_id).run();
      await record(env, settings, { user_id: e.target_id, kind, reason: e.reason ?? null, moderator_id: e.user_id, until });
      const names = await namesOf(env, [e.user_id, e.target_id]);
      await audit(env, { id: e.user_id, username: names.get(e.user_id)! }, 'members', 'Members', `${did[kind]} ${names.get(e.target_id)}`);
    },
  },
  jobs: {
    unban: async ({ env, settings }, _data: object, job) => {
      await discord(env, 'DELETE', `/guilds/${env.GUILD_ID}/bans/${job.user_id}`, undefined, 'The ban ended').catch((error) => { if (error.status !== 404) throw error; });
      await record(env, settings, { user_id: job.user_id!, kind: 'unban', reason: 'The ban ended', moderator_id: env.DISCORD_CLIENT_ID, until: null });
    },
  },
};
