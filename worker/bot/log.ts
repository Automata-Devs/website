import type { IconName } from '../../src/lib/icons.ts';
import { DiscordError, guildOf } from '../discord.ts';
import { edit, plan, post, type Dispatch, type Part } from './kit.ts';
import type { Joined } from './members.ts';
import { born, card, cut, icon, message, plain, quote, text, when, type Component } from './ui.ts';

export type Entry = { action_type: number; user_id: string | null; target_id: string | null; reason?: string; options?: { id?: string; type?: string }; changes?: { key: string; new_value?: unknown; old_value?: unknown }[] };
type Kind = 'make' | 'change' | 'delete' | 'once';
const user = (id: string | null) => (id ? `<@${id}>` : 'Someone'), role = (id: string | null) => `<@&${id}>`, channel = (id: string | null) => `<#${id}>`, none = () => '';
/** Someone who may be gone, whose name Discord then no longer shows. */
const person = (id: string | null) => `${user(id)} (\`${id}\`)`;
// Discord's audit log numbers, with the group in the settings, the words, what it was about, and whether later changes to the same thing belong to it.
const actions: Record<number, [string, string, (id: string | null) => string, Kind]> = {
  1: ['server', 'changed the server settings', none, 'change'],
  10: ['channels', 'made the channel', channel, 'make'], 11: ['channels', 'changed the channel', channel, 'change'], 12: ['channels', 'deleted the channel', none, 'delete'],
  13: ['channels', 'changed the channel', channel, 'change'], 14: ['channels', 'changed the channel', channel, 'change'], 15: ['channels', 'changed the channel', channel, 'change'],
  20: ['moderation', 'kicked', person, 'once'], 22: ['moderation', 'banned', person, 'once'], 23: ['moderation', 'unbanned', person, 'once'],
  24: ['moderation', 'gave a timeout to', user, 'once'],
  25: ['roles', 'changed the roles of', user, 'change'], 28: ['server', 'added the bot', user, 'once'],
  30: ['roles', 'made the role', role, 'make'], 31: ['roles', 'changed the role', role, 'change'], 32: ['roles', 'deleted the role', none, 'delete'],
  50: ['server', 'made a webhook', none, 'make'], 51: ['server', 'changed a webhook', none, 'change'], 52: ['server', 'deleted a webhook', none, 'delete'],
  60: ['server', 'added an emoji', none, 'make'], 61: ['server', 'changed an emoji', none, 'change'], 62: ['server', 'deleted an emoji', none, 'delete'],
  110: ['channels', 'made the thread', channel, 'make'], 112: ['channels', 'deleted the thread', none, 'delete'],
  140: ['server', 'made an AutoMod rule', none, 'make'], 141: ['server', 'changed an AutoMod rule', none, 'change'], 142: ['server', 'deleted an AutoMod rule', none, 'delete'],
};

// The names Discord shows, by the number of the bit.
const permissions: Record<number, string> = {
  0: 'Create Invite', 1: 'Kick Members', 2: 'Ban Members', 3: 'Administrator', 4: 'Manage Channels', 5: 'Manage Server', 6: 'Add Reactions', 7: 'View Audit Log', 8: 'Priority Speaker', 9: 'Video',
  10: 'View Channels', 11: 'Send Messages', 12: 'Send Text-to-Speech Messages', 13: 'Manage Messages', 14: 'Embed Links', 15: 'Attach Files', 16: 'Read Message History', 17: 'Mention Everyone',
  18: 'Use External Emoji', 19: 'View Server Insights', 20: 'Connect', 21: 'Speak', 22: 'Mute Members', 23: 'Deafen Members', 24: 'Move Members', 25: 'Use Voice Activity', 26: 'Change Nickname',
  27: 'Manage Nicknames', 28: 'Manage Roles', 29: 'Manage Webhooks', 30: 'Manage Expressions', 31: 'Use Application Commands', 32: 'Request to Speak', 33: 'Manage Events', 34: 'Manage Threads',
  35: 'Create Public Threads', 36: 'Create Private Threads', 37: 'Use External Stickers', 38: 'Send Messages in Threads', 39: 'Use Activities', 40: 'Time Out Members', 41: 'View Monetization Analytics',
  42: 'Use Soundboard', 43: 'Create Expressions', 44: 'Create Events', 45: 'Use External Sounds', 46: 'Send Voice Messages', 48: 'Set Voice Channel Status', 49: 'Create Polls', 50: 'Use External Apps',
  51: 'Pin Messages', 52: 'Bypass Slowmode',
};
const bits = (value: unknown) => BigInt(typeof value === 'string' || typeof value === 'number' ? value : 0);
const some = (list: string[], max = 15) => (list.length > max ? `${list.slice(0, max).join(', ')} and ${list.length - max} more` : list.join(', '));
function names(value: bigint) {
  const list = [];
  for (let bit = 0; value >> BigInt(bit); bit++) if ((value >> BigInt(bit)) & 1n) list.push(permissions[bit] ?? `Permission ${bit}`);
  return some(list);
}

const words = (list: string[]) => (v: unknown) => list[Number(v ?? 0)] ?? String(v);
const time = (unit: number) => (v: unknown) => {
  const s = Number(v ?? 0) * unit;
  return !s ? 'off' : s % 86400 === 0 ? `${s / 86400} d` : s % 3600 === 0 ? `${s / 3600} h` : s % 60 === 0 ? `${s / 60} min` : `${s} s`;
};
const colour = (v: unknown) => (v ? `#${Number(v).toString(16).padStart(6, '0')}` : 'none');
const colours = (v: unknown) => { const c = (v ?? {}) as Record<string, unknown>; return [c.primary_color, c.secondary_color, c.tertiary_color].filter(Boolean).map(colour).join(' + ') || 'none'; };
const types = words(['text', '', 'voice', '', 'category', 'announcement', '', '', '', '', 'announcement thread', 'public thread', 'private thread', 'stage', '', 'forum', 'media']);
const place = (v: unknown) => (v ? channel(String(v)) : 'none');
const shown = (v: unknown) => (v === null || v === undefined || v === '' ? 'none' : typeof v === 'boolean' ? (v ? 'yes' : 'no') : plain(cut(String(v).replace(/\s+/g, ' '), 150)));
/** What the change is called and how its values read. Without the last one, only that it changed is shown. */
const fields: Record<string, [string, ((value: unknown) => string)?]> = {
  name: ['Name', shown], color: ['Colour', colour], colors: ['Colour', colours], hoist: ['Shown separately', shown], mentionable: ['Anyone can mention it', shown], unicode_emoji: ['Emoji', shown],
  type: ['Type', types], topic: ['Topic', shown], nsfw: ['Age-restricted', shown], rate_limit_per_user: ['Slowmode', time(1)], default_thread_rate_limit_per_user: ['Slowmode in threads', time(1)], parent_id: ['Category', place],
  bitrate: ['Bitrate', (v) => `${Number(v ?? 0) / 1000} kbps`], user_limit: ['User limit', (v) => (v ? String(v) : 'none')], rtc_region: ['Region', (v) => (v ? shown(v) : 'automatic')],
  auto_archive_duration: ['Closes after', time(60)], default_auto_archive_duration: ['Threads close after', time(60)], invitable: ['Members can invite others', shown],
  description: ['Description', shown], owner_id: ['Owner', (v) => user(v as string)], channel_id: ['Channel', place], enabled: ['On', shown],
  verification_level: ['Verification', words(['none', 'low', 'medium', 'high', 'highest'])], explicit_content_filter: ['Media filter', words(['off', 'members without roles', 'everyone'])],
  default_message_notifications: ['Notifications', words(['all messages', 'only mentions'])], mfa_level: ['Staff need two-factor login', words(['no', 'yes'])],
  afk_channel_id: ['AFK channel', place], afk_timeout: ['AFK after', time(1)], system_channel_id: ['System messages', place], rules_channel_id: ['Rules channel', place], public_updates_channel_id: ['Updates channel', place],
  vanity_url_code: ['Invite link', shown], preferred_locale: ['Language', shown], icon_hash: ['Icon'], avatar_hash: ['Picture'], splash_hash: ['Invite background'], banner_hash: ['Banner'],
  communication_disabled_until: ['Until', (v) => (v ? when(Date.parse(String(v)), 'f') : 'none')], trigger_metadata: ['Filter'], actions: ['What happens'], exempt_roles: ['Roles it skips'], exempt_channels: ['Channels it skips'], available_tags: ['Tags'],
};
// Inner workings of Discord that tell staff nothing
const hidden = new Set(['id', 'guild_id', 'application_id', 'creator_id', 'position', 'flags', 'permission_overwrites', 'allow_new', 'deny_new', 'permissions_new', 'trigger_type', 'event_type']);

/** One thing that was changed, with every change to it: its value before the first and after the last one. */
type Block = { action: number; target: string | null; name?: string; reason?: string; changes: Record<string, [unknown, unknown]> };
type Open = { channel: string; message: string; first: number; count: number; blocks: Block[] };

export function blockOf(e: Entry): Block | undefined {
  if (!actions[e.action_type]) return;
  const kind = actions[e.action_type][3], block: Block = { action: e.action_type, target: e.target_id, reason: e.reason, changes: {} };
  const list = e.changes ?? [];
  if (e.action_type === 24 && !list.some((c) => c.key === 'communication_disabled_until')) return;
  const both = list.some((c) => c.key === 'colors');
  for (const { key, old_value = null, new_value = null } of list) {
    if (key === '$add' || key === '$remove') for (const r of new_value as { id: string }[]) block.changes[`role:${r.id}`] = [key === '$remove', key === '$add'];
    else if ((key === 'allow' || key === 'deny') && e.options?.id) block.changes[`${key}:${e.options.type}:${e.options.id}`] = [old_value, new_value];
    else if (key === 'permission_overwrites' && kind === 'make' && Array.isArray(new_value)) for (const o of new_value) for (const way of ['allow', 'deny']) block.changes[`${way}:${o.type}:${o.id}`] = [null, o[way]];
    else if (!hidden.has(key) && !(key === 'color' && both) && !(key === 'type' && ![10, 11, 12, 110, 112].includes(e.action_type))) block.changes[key] = [old_value, new_value];
  }
  const name = list.find((c) => c.key === 'name');
  if (name && actions[e.action_type][2] === none && e.action_type !== 1) block.name = String((kind === 'delete' ? name.old_value : name.new_value) ?? '');
  if (block.name && kind !== 'change') delete block.changes.name;
  return block;
}

/** Adds a change to the others. More changes to the same thing become one. */
export function add(blocks: Block[], next: Block): Block[] {
  const [group, , about, kind] = actions[next.action];
  const i = kind === 'change' ? blocks.findLastIndex((b) => b.target === next.target && actions[b.action][0] === group && actions[b.action][2] === about) : -1;
  if (i < 0 || !['make', 'change'].includes(actions[blocks[i].action][3])) return [...blocks, next];
  const last = blocks[i], changes = { ...last.changes };
  for (const [key, [before, after]] of Object.entries(next.changes)) changes[key] = [changes[key]?.[0] ?? before, after];
  // Something new without a mention has its name in the sentence already
  if (last.name && actions[last.action][3] === 'make') delete changes.name;
  return blocks.with(i, { ...last, changes, name: next.name ?? last.name, reason: next.reason ?? last.reason });
}

function details({ action, changes }: Block): string[] {
  const kind = actions[action][3], lines: string[] = [], who = new Map<string, Record<string, [unknown, unknown]>>(), added: string[] = [], removed: string[] = [];
  const back = (values: [unknown, unknown]) => kind === 'change' && JSON.stringify(values[0]) === JSON.stringify(values[1]);
  for (const [key, values] of Object.entries(changes)) {
    const [before, after] = values, [way, ...rest] = key.split(':');
    if (way === 'role') {
      // Given and taken again, or the other way around
      if (before === after) lines.push(`${role(rest[0])}: back to how it was`);
      else (after ? added : removed).push(role(rest[0]));
    } else if (rest.length) who.set(rest.join(':'), { ...who.get(rest.join(':')), [way]: values });
    else if (back(values)) lines.push(`${fields[key]?.[0] ?? (key === 'permissions' ? 'Permissions' : shown(key.replaceAll('_', ' ')))}: back to how it was`);
    else if (key === 'permissions') {
      const [old, now] = [bits(before), bits(after)];
      if (kind !== 'change') { if (old | now) lines.push(`Permissions: ${names(old | now)}`); continue; }
      if (now & ~old) lines.push(`Permissions added: ${names(now & ~old)}`);
      if (old & ~now) lines.push(`Permissions removed: ${names(old & ~now)}`);
    } else {
      const [title, read] = fields[key] ?? [shown(key.replaceAll('_', ' ')).replace(/^./, (c) => c.toUpperCase())];
      if (kind === 'change') lines.push(read ? `${title}: ${read(before)} → ${read(after)}` : `${title}: ${before === null ? 'added' : after === null ? 'removed' : 'changed'}`);
      // Of something new or deleted, only what isn't the default
      else { const value = kind === 'delete' ? before : after; if (read && (value || key === 'type') && read(value) !== 'none') lines.push(`${title}: ${read(value)}`); }
    }
  }
  if (added.length) lines.push(`Added: ${some(added)}`);
  if (removed.length) lines.push(`Removed: ${some(removed)}`);
  for (const [key, { allow = [0, 0], deny = [0, 0] }] of who) {
    const [type, id] = key.split(':'), [a0, a1, d0, d1] = [...allow, ...deny].map(bits);
    const parts = [[a1 & ~a0, 'allowed'], [d1 & ~d0, 'denied'], [((a0 & ~a1) | (d0 & ~d1)) & ~a1 & ~d1, 'back to default']] as const;
    const said = parts.filter(([value]) => value).map(([value, title]) => `${title} ${names(value)}`).join('; ');
    if (said) lines.push(`${type === '1' ? user(id) : role(id)}: ${said}`);
    else if (kind === 'change') lines.push(`${type === '1' ? user(id) : role(id)}: permissions back to how they were`);
  }
  return lines;
}

const groups: Record<string, [IconName, string]> = { moderation: ['gavel', 'Moderation'], roles: ['roles', 'Roles'], channels: ['messages', 'Channels'], server: ['home', 'Server'] };
/** How much of one change is shown, so that every change fits in a message. */
const LONGEST = 1500;

export function draw(who: string | null, { blocks, count, first }: Pick<Open, 'blocks' | 'count' | 'first'>, now = Date.now()): Component {
  // The same change to several people or things is told once
  const told: { group: string; words: string; about: string[]; more: string }[] = [];
  for (const block of blocks) {
    const [group, usual, about] = actions[block.action];
    const ended = block.action === 24 && !block.changes.communication_disabled_until[1];
    const lines = ended ? [] : details(block);
    let size = 0;
    const fit = lines.filter((l) => (size += l.length + 3) < LONGEST);
    const more = [...fit.map((l) => `\n- ${l}`), fit.length < lines.length ? `\n- and ${lines.length - fit.length} more` : '', block.reason ? `\n${quote(block.reason)}` : ''].join('');
    const what = about(block.target) || (block.name ? `**${plain(block.name)}**` : ''), say = ended ? 'ended the timeout of' : usual;
    const same = told.find((t) => about !== none && t.words === say && t.more === more);
    if (!same) told.push({ group, words: say, about: [what], more });
    else if (!same.about.includes(what)) same.about.push(what);
  }
  const used = new Set(told.map((t) => t.group)), [name, title] = used.size > 1 ? (['edit', 'Several changes'] as const) : groups[told[0].group];
  const line = (t: (typeof told)[number]) => [t.words, t.about.filter(Boolean).join(', ')].filter(Boolean).join(' ');
  const time = count > 1 ? `\n-# ${count} changes  ·  ${when(first, 'T')} to ${when(now, 'T')}` : '';
  if (told.length === 1) return card(name, title, `${user(who)} ${line(told[0])}${told[0].more}${time}`);
  return card(name, title, `By ${user(who)}${time}`, told.map((t) => text(`${used.size > 1 ? icon(groups[t.group][0]) : ''}${line(t).replace(/^./, (c) => c.toUpperCase())}${t.more}`)));
}

/** Discord takes 40 parts and 4,000 characters in a message. */
const fits = (c: Component) => { const all = JSON.stringify(c).length; return (c.components as Component[]).length <= 25 && all < 3900; };

/** Changes by the same person belong together until there is none for this long. */
const TOGETHER = 5 * 60e3;
/** Between two updates of the log, so that many changes at once don't run into Discord's limits. */
const PAUSE = 1000;

async function write({ env, settings }: Dispatch, who: string | null, entries: Block[]) {
  const now = Date.now(), to = settings.log.channel;
  // Kept as a job without work, so it goes away by itself when the time is over
  const found = await env.DB.prepare("SELECT id, data FROM jobs WHERE kind = 'log' AND user_id IS ? AND at > ? ORDER BY id DESC LIMIT 1").bind(who, now).first<{ id: number; data: string }>();
  let job = found?.id, open: Open | undefined = found ? JSON.parse(found.data) : undefined;
  if (open?.channel !== to) open = job = undefined;

  const save = async () => {
    if (!open) return;
    const body = message(draw(who, open, now));
    if (job) {
      // Saved first: when the edit fails, the next one still has everything
      await env.DB.prepare('UPDATE jobs SET at = ?, data = ? WHERE id = ?').bind(now + TOGETHER, JSON.stringify(open), job).run();
      try { await edit(env, to, open.message, body); return; } catch (error) {
        // Someone deleted the message: start a new one
        if (!(error instanceof DiscordError && error.status === 404)) throw error;
        await env.DB.prepare('DELETE FROM jobs WHERE id = ?').bind(job).run();
      }
    }
    open.message = (await post(env, to, body)).id;
    job = await plan(env, 'log', now + TOGETHER, open, who);
  };

  for (const entry of entries) {
    const next: Open = open ? { ...open, count: open.count + 1, blocks: add(open.blocks, entry) } : { channel: to, message: '', first: now, count: 1, blocks: [entry] };
    if (open && !fits(draw(who, next, now))) {
      await save();
      open = { channel: to, message: '', first: now, count: 1, blocks: [entry] };
      job = undefined;
    } else open = next;
  }
  await save();
}

// Events arrive while the one before is still being written. They wait here and are then written together.
// Only the one object that holds the connection to Discord uses this, so there is never a second list.
let waiting: { where: Dispatch; who: string | null; block: Block }[] = [];
let running: Promise<void> | undefined;
let began = 0;
async function drain() {
  while (waiting.length) {
    began = Date.now();
    const all = waiting;
    waiting = [];
    for (const [who, list] of Map.groupBy(all, (w) => w.who)) await write(list.at(-1)!.where, who, list.map((w) => w.block)).catch((error) => console.error('log', error));
    if (waiting.length) await new Promise((resolve) => setTimeout(resolve, PAUSE));
  }
  running = undefined;
}

const tell = ({ env, settings }: Dispatch, body: Component) => post(env, settings.log.channel, message(body));
async function about({ env }: Dispatch, m: Joined, more: string[] = []) {
  const members = (await guildOf(env, true).catch(() => undefined))?.approximate_member_count, since = born(m.user.id);
  return [`${user(m.user.id)}  ·  \`${m.user.username}\`${m.user.bot ? '  ·  bot' : ''}`, m.user.global_name ? `Display name: ${plain(m.user.global_name)}` : '', `On Discord since ${when(since, 'D')} (${when(since)})`,
    ...more, members ? `Members now: ${members}` : '', `-# ${m.user.id}`].filter(Boolean).join('\n');
}

export const log: Part = {
  id: 'log',
  on: (s) => s.log.on && !!s.log.channel,
  events: {
    GUILD_AUDIT_LOG_ENTRY_CREATE: async (where, e: Entry) => {
      // What the bot does itself is already in the case channel
      if (e.user_id === where.env.DISCORD_CLIENT_ID) return;
      const block = blockOf(e);
      if (!block || !where.settings.log.events.includes(actions[block.action][0])) return;
      waiting.push({ where, who: e.user_id, block });
      // One that takes this long was cut off when the object restarted, and never ends
      if (!running || Date.now() - began > 60e3) running = drain();
      await running;
    },
    GUILD_MEMBER_ADD: async (where, m: Joined) => {
      if (!where.settings.log.events.includes('members')) return;
      const fresh = Date.now() - born(m.user.id) < 7 * 86400e3;
      await tell(where, card('welcome', 'Joined', await about(where, m, [fresh ? '**New account**, less than a week old' : '', m.pending ? 'Still has to accept the rules' : ''])));
    },
    GUILD_MEMBER_REMOVE: async (where, m: Joined) => {
      if (where.settings.log.events.includes('members')) await tell(where, card('logout', 'Left', await about(where, m)));
    },
  },
};
