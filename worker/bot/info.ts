import type { IconName } from '../../src/lib/icons.ts';
import { projects, site } from '../../src/lib/site.ts';
import { guildOf, type Member } from '../discord.ts';
import { say, slow, update, whisper, type Command, type Part, type Use } from './kit.ts';
import { born, card, cut, emoji, icon, line, linkButton, row, text, when, type Component } from './ui.ts';
import { mayAsk, whoIs } from './leave.ts';
import { commandsFor } from './parts.ts';

const avatar = (user: { id: string; avatar?: string | null }) => user.avatar ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.webp?size=256` : `https://cdn.discordapp.com/embed/avatars/${Number((BigInt(user.id) >> 22n) % 6n)}.png`;

function overview(): Component {
  return card('code', 'What we make', site.description, [
    line(),
    text(projects.map((p) => `${icon(p.slug)}**${p.name}**  ·  ${p.kind}\n-# ${p.summary}`).join('\n\n')),
    row({ type: 3, custom_id: 'project', placeholder: 'Look at a project', options: projects.map((p) => ({ label: p.name, value: p.slug, description: p.kind, ...emoji(p.slug) })) }),
    row(linkButton(site.url, 'Website', 'home'), linkButton(site.github, 'GitHub', 'github')),
  ]);
}

function project(slug: string): Component {
  const p = projects.find((one) => one.slug === slug)!;
  return card(p.slug, p.name, `${p.summary}\n-# ${p.status}`, [
    line(),
    text(p.features.map((f) => `${icon(f.icon)}**${f.title}**\n${f.text}`).join('\n\n')),
    row(...(p.get ? [linkButton(p.get.href, p.get.label, p.get.icon)] : []), linkButton(`${site.url}/projects/${p.slug}`, 'More about it', 'link'), linkButton(p.source, 'Source code', 'github')),
  ]);
}

const groups: [string, Record<string, IconName>][] = [
  ['For everyone', { projects: 'code', links: 'link', faq: 'question', server: 'home', user: 'people', help: 'bot' }],
  ['Join in', { suggest: 'idea', poll: 'poll', rank: 'levels', leaderboard: 'trophy', roles: 'roles', remind: 'clock', reminders: 'pending', afk: 'clock' }],
  ['Moderation', { warn: 'error', timeout: 'clock', kick: 'logout', ban: 'blocked', unban: 'check', purge: 'trash', slowmode: 'pending', lock: 'lock', unlock: 'check', role: 'roles', cases: 'gavel', security: 'shield', lockdown: 'lock' }],
  ['Staff', { announce: 'promote', giveaway: 'gift', fire: 'close', loa: 'event', panel: 'point', settings: 'settings' }],
];

async function help(use: Use): Promise<Component> {
  // Discord can't hide /loa from people who aren't staff
  const staff = mayAsk(await whoIs(use.env, use.member));
  const commands = commandsFor(use.settings).filter((c) => !c.type || c.type === 1).filter((c) => !c.default_member_permissions || use.can(BigInt(c.default_member_permissions))).filter((c) => c.name !== 'loa' || staff);
  const shown = groups.map(([title, names]) => {
    const lines = Object.entries(names).flatMap(([name, look]) => commands.filter((c) => c.name === name).map((c) => `${icon(look)}\`/${c.name}\`  ${c.description}`));
    return lines.length ? `**${title}**\n${lines.join('\n')}` : '';
  }).filter(Boolean);
  const reports = use.settings.reports.on && use.settings.reports.channel;
  return card('bot', 'What I can do', 'You only see what you can use.', [line(), text(shown.join('\n\n')),
    ...(reports ? [text('-# To report a message, press and hold it or right-click it, then choose Apps and Report message.')] : []),
    row(linkButton(site.url, 'Website', 'home'), linkButton(site.discord, 'Invite a friend', 'discord'))]);
}

async function person(use: Use, id: string): Promise<Component> {
  const user = use.picked.users?.[id] ?? use.user;
  const member = (use.picked.members?.[id] ?? (id === use.user.id ? use.member : undefined)) as Member | undefined;
  const created = born(id);
  const roles = member?.roles.map((r) => `<@&${r}>`) ?? [];
  return card(user.bot ? 'bot' : 'roles', user.global_name ? cut(user.global_name, 32).replace(/[*_~`|]/g, '\\$&') : user.username, `<@${id}>  ·  \`${user.username}\``, [
    line(),
    text([`${icon('discord')}**On Discord since** ${when(created, 'D')} (${when(created)})`, member ? `${icon('home')}**In this server since** ${when(Date.parse(member.joined_at), 'D')} (${when(Date.parse(member.joined_at))})` : `${icon('close')}Not in this server`,
      ...(roles.length ? [`${icon('roles')}**Roles** ${roles.slice(0, 20).join(' ')}${roles.length > 20 ? ` and ${roles.length - 20} more` : ''}`] : [])].join('\n')),
  ], avatar(user));
}

const commands: Command[] = [
  { name: 'help', description: 'See what the bot can do', run: async (use) => whisper(await help(use)) },
  { name: 'projects', description: 'See what Automata Devs makes', run: () => say(overview()) },
  { name: 'links', description: 'Our website and social media', run: () => say(card('link', 'Find us here', undefined, [row(
    linkButton(site.url, 'Website', 'home'), linkButton(site.discord, 'Discord', 'discord'), linkButton(site.github, 'GitHub', 'github'),
  ), row(...site.socials.slice(0, 5).map((s) => linkButton(s.href, s.name, s.icon)))])) },
  { name: 'server', description: 'Facts about this server', run: (use) => slow(use, async () => {
    const guild = await guildOf(use.env, true);
    const created = born(guild.id);
    return card('home', guild.name, guild.description ?? site.description, [line(), text([
      `${icon('people')}**Members** ${guild.approximate_member_count?.toLocaleString('en') ?? 'unknown'}, ${guild.approximate_presence_count?.toLocaleString('en') ?? 'unknown'} online`,
      `${icon('event')}**Started** ${when(created, 'D')}`, `${icon('crown')}**Owner** <@${guild.owner_id}>`, `${icon('fast')}**Boosts** ${guild.premium_subscription_count ?? 0}`,
    ].join('\n')), row(linkButton(site.discord, 'Invite a friend', 'discord'), linkButton(site.rules, 'Rules', 'shield'))],
    guild.icon ? `https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.webp?size=256` : undefined);
  }, 'public') },
  { name: 'user', description: 'Facts about a member', options: [{ type: 6, name: 'user', description: 'Who? Leave empty for yourself' }], run: async (use) => whisper(await person(use, String(use.values.user ?? use.user.id))) },
  { name: 'User info', type: 2, run: async (use) => whisper(await person(use, use.event.data.target_id!)) },
];

export const info: Part = { id: 'info', commands, actions: { project: (use) => update(project(use.event.data.values![0])) } };

/** /faq, with the questions staff wrote in the settings. */
export const faq: Part = {
  id: 'faq',
  commands: [{
    name: 'faq', description: 'Get the answer to a common question',
    options: [{ type: 3, name: 'question', description: 'What do you want to know?', required: true, autocomplete: true }, { type: 6, name: 'for', description: 'Who is this for?' }],
    complete: (use, typed) => use.settings.faq.answers.filter((a) => a.question.toLowerCase().includes(typed.toLowerCase())).map((a) => ({ name: a.question, value: a.question })),
    run: (use) => {
      const asked = String(use.values.question).toLowerCase();
      const answers = use.settings.faq.answers;
      const found = answers.find((a) => a.question.toLowerCase() === asked) ?? answers.find((a) => a.question.toLowerCase().includes(asked));
      if (!found) return whisper(card('error', 'I don’t know that one', 'Pick a question from the list while you type.'));
      const target = use.values.for as string | undefined;
      return say(card('question', found.question, `${found.answer}${target ? `\n-# For <@${target}>` : ''}`), target ? { users: [target] } : {});
    },
  }],
};
