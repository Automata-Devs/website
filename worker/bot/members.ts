import type { IconName } from '../../src/lib/icons.ts';
import { giveRole, guildOf, unsafe, type User } from '../discord.ts';
import { post, type Dispatch, type Part } from './kit.ts';
import { born, card, message, plain, quote, when, type Component } from './ui.ts';

type Joined = { user: User; roles: string[]; pending?: boolean };
const waiting = (id: string) => `screening:${id}`;

async function firstRoles({ env, settings: { welcome } }: Dispatch, id: string) {
  if (!welcome.roles.length) return;
  const refused = await unsafe(env, welcome.roles);
  for (const role of welcome.roles.filter((r) => !refused.has(r))) await giveRole(env, id, role, 'New member').catch((error) => console.error('first role', error));
}

export const welcome: Part = {
  id: 'welcome',
  events: {
    GUILD_MEMBER_ADD: async (where, m: Joined) => {
      const { env, settings: { welcome: s } } = where;
      if (m.user.bot) return;
      if (s.channel) {
        const guild = await guildOf(env, true);
        const fill: Record<string, string> = { '{user}': `<@${m.user.id}>`, '{name}': plain(m.user.global_name ?? m.user.username), '{server}': guild.name, '{count}': String(guild.approximate_member_count ?? '') };
        const body = s.message.replace(/\{(user|name|server|count)\}/g, (key) => fill[key]);
        const image = m.user.avatar ? `https://cdn.discordapp.com/avatars/${m.user.id}/${m.user.avatar}.webp?size=256` : undefined;
        await post(env, s.channel, message(card('welcome', `Welcome to ${guild.name}`, body, [], image), { users: [m.user.id] })).catch((error) => console.error('welcome', error));
      }
      // Whoever still has to accept the rules gets their roles after that
      if (m.pending) await env.DB.prepare("INSERT INTO bot_state (key, value) VALUES (?, '') ON CONFLICT DO NOTHING").bind(waiting(m.user.id)).run();
      else await firstRoles(where, m.user.id);
    },
    GUILD_MEMBER_UPDATE: async (where, m: Joined) => {
      if (m.pending !== false) return;
      const { meta } = await where.env.DB.prepare('DELETE FROM bot_state WHERE key = ?').bind(waiting(m.user.id)).run();
      if (meta.changes) await firstRoles(where, m.user.id);
    },
    GUILD_MEMBER_REMOVE: async ({ env, settings: { welcome: s } }, m: Joined) => {
      await env.DB.prepare('DELETE FROM bot_state WHERE key = ?').bind(waiting(m.user.id)).run();
      if (s.leave && s.channel && !m.user.bot) await post(env, s.channel, message(card('welcome', 'Goodbye', `**${plain(m.user.global_name ?? m.user.username)}** left the server.`)));
    },
  },
};

type Entry = { action_type: number; user_id: string | null; target_id: string | null; reason?: string; changes?: { key: string; new_value?: unknown; old_value?: unknown }[] };
const user = (id: string | null) => `<@${id}>`, role = (id: string | null) => `<@&${id}>`, channel = (id: string | null) => `<#${id}>`, none = () => '';
// Discord's audit log numbers, with the group in the settings, the words and what it was about.
const actions: Record<number, [string, string, (id: string | null) => string]> = {
  1: ['server', 'changed the server settings', none],
  10: ['channels', 'made the channel', channel], 11: ['channels', 'changed the channel', channel], 12: ['channels', 'deleted a channel', none],
  13: ['channels', 'changed who can use', channel], 14: ['channels', 'changed who can use', channel], 15: ['channels', 'changed who can use', channel],
  20: ['moderation', 'kicked', user], 22: ['moderation', 'banned', user], 23: ['moderation', 'unbanned', user],
  25: ['roles', 'changed the roles of', user], 28: ['server', 'added the bot', user],
  30: ['roles', 'made the role', role], 31: ['roles', 'changed the role', role], 32: ['roles', 'deleted a role', none],
  50: ['server', 'made a webhook', none], 51: ['server', 'changed a webhook', none], 52: ['server', 'deleted a webhook', none],
  60: ['server', 'added an emoji', none], 61: ['server', 'changed an emoji', none], 62: ['server', 'deleted an emoji', none],
  110: ['channels', 'made the thread', channel], 112: ['channels', 'deleted a thread', none],
  140: ['server', 'made an AutoMod rule', none], 141: ['server', 'changed an AutoMod rule', none], 142: ['server', 'deleted an AutoMod rule', none],
};

function entryText(e: Entry): [string, string] | undefined {
  const change = (key: string) => e.changes?.find((c) => c.key === key);
  if (e.action_type === 24) {
    const timeout = change('communication_disabled_until');
    if (!timeout) return;
    const until = timeout.new_value ? Date.parse(String(timeout.new_value)) : 0;
    return ['moderation', until ? `gave ${user(e.target_id)} a timeout until ${when(until, 'f')}` : `ended the timeout of ${user(e.target_id)}`];
  }
  const known = actions[e.action_type];
  if (!known) return;
  const [group, words, about] = known;
  const list = (key: string, sign: string) => ((change(key)?.new_value as { id: string }[] | undefined) ?? []).map((r) => `${sign} ${role(r.id)}`);
  const name = about === none ? change('name')?.old_value ?? change('name')?.new_value : undefined;
  return [group, [words, about(e.target_id), typeof name === 'string' ? `**${plain(name)}**` : '', ...(e.action_type === 25 ? [':', ...list('$add', '+'), ...list('$remove', '−')] : [])].filter(Boolean).join(' ').replace(' :', ':')];
}

const groups: Record<string, [IconName, string]> = { moderation: ['gavel', 'Moderation'], roles: ['roles', 'Roles'], channels: ['messages', 'Channels'], server: ['home', 'Server'] };
const tell = ({ env, settings }: Dispatch, body: Component) => post(env, settings.log.channel, message(body));

export const log: Part = {
  id: 'log',
  on: (s) => s.log.on && !!s.log.channel,
  events: {
    GUILD_AUDIT_LOG_ENTRY_CREATE: async (where, e: Entry) => {
      // What the bot does itself is already in the case channel
      if (e.user_id === where.env.DISCORD_CLIENT_ID) return;
      const found = entryText(e);
      if (!found || !where.settings.log.events.includes(found[0])) return;
      await tell(where, card(...groups[found[0]], `${user(e.user_id)} ${found[1]}.${e.reason ? `\n${quote(e.reason)}` : ''}`));
    },
    GUILD_MEMBER_ADD: async (where, m: Joined) => {
      if (where.settings.log.events.includes('members')) await tell(where, card('welcome', 'Joined', `${user(m.user.id)}  ·  \`${m.user.username}\`\nOn Discord since ${when(born(m.user.id), 'D')}\n-# ${m.user.id}`));
    },
    GUILD_MEMBER_REMOVE: async (where, m: Joined) => {
      if (where.settings.log.events.includes('members')) await tell(where, card('logout', 'Left', `${user(m.user.id)}  ·  \`${m.user.username}\`\n-# ${m.user.id}`));
    },
  },
};
