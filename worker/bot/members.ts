import { giveRole, guildOf, unsafe, type User } from '../discord.ts';
import { post, type Dispatch, type Part } from './kit.ts';
import { card, message, plain } from './ui.ts';

export type Joined = { user: User; roles: string[]; pending?: boolean };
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
