// On the website a mention is "@username" or "#channel". Discord wants an id, so this changes one into the other.
import { byName, split, type ChannelKind, type Mention } from '../src/lib/mentions.ts';
import { everyone } from './bot/sync.ts';
import { channelsOf, guildOf, permission, powers, type Channel, type Guild, type Member } from './discord.ts';
import type { Env } from './env.ts';

type Known = Mention & { id: string };
// Discord's numbers for the types of channels. 15 is a forum and 16 one for media
const kinds: Record<number, ChannelKind> = { 2: 'voice', 5: 'news', 13: 'stage', 15: 'forum', 16: 'forum' };

/** Whether this member sees the channel in Discord. */
export function sees(guild: Guild, { user, roles }: { user: { id: string }; roles: string[] }, { permission_overwrites: rules = [] }: Channel) {
  let mine = powers(guild, user.id, roles);
  if (mine & permission.admin) return true;
  // Discord's order: everyone, then all roles together, then the member
  for (const ids of [[guild.id], roles, [user.id]]) {
    const some = rules.filter((rule) => ids.includes(rule.id));
    for (const { deny } of some) mine &= ~BigInt(deny);
    for (const { allow } of some) mine |= BigInt(allow);
  }
  return !!(mine & permission.view);
}

/** The members of the server and the channels this member can see. */
async function known(env: Env, member: Member): Promise<Known[]> {
  const [guild, channels, people] = await Promise.all([
    guildOf(env),
    channelsOf(env),
    // Channels still work when Discord doesn't show who is in the server
    everyone(env).catch((error) => { console.error('mentions', error); return []; }),
  ]);
  return [
    ...people.filter((m) => !m.user.bot).map(({ user }): Known => ({ id: user.id, sign: '@', name: user.username, ...(user.global_name && { shown: user.global_name }), picture: `/mentions/picture/${user.id}/${user.avatar ?? Number((BigInt(user.id) >> 22n) % 6n)}` })),
    ...channels.filter((c) => sees(guild, member, c)).map((c): Known => ({ id: c.id, sign: '#', name: c.name, kind: kinds[c.type] ?? 'text', ...(c.group && { group: c.group }) })),
  ];
}

/** What the fields on the website offer. */
export const mentions = async (env: Env, member: Member): Promise<Mention[]> => (await known(env, member)).map(({ sign, name, shown, picture, kind, group }) => ({ sign, name, shown, picture, kind, group }));

/** A member's profile picture, or one of Discord's six standard ones. It goes through us, so Discord doesn't see who looks. */
export async function picture(path: string) {
  const [, user, image] = path.match(/^\/mentions\/picture\/(\d{17,20})\/([0-5]|(?:a_)?[0-9a-f]{32})$/) ?? [];
  const found = user && await fetch(`https://cdn.discordapp.com/${image.length === 1 ? `embed/avatars/${image}.png` : `avatars/${user}/${image}.webp?size=64`}`);
  if (!found || !found.ok) return new Response('Not found', { status: 404 });
  return new Response(found.body, { headers: { 'content-type': found.headers.get('content-type') ?? 'image/webp', 'cache-control': 'public, max-age=86400' } });
}

/**
 * Gets what it takes to change the names in these texts into mentions. The function it returns changes one text,
 * and leaves the names in it when the text would get longer than `max`.
 */
export async function linker(env: Env, member: Member, texts: unknown) {
  const names = byName(/[@#]/.test(JSON.stringify(texts) ?? '') ? await known(env, member) : []);
  return (text: string, max = Infinity) => {
    const linked = split(text, names).map((part) => (part.mention ? `<${part.mention.sign}${part.mention.id}>` : part.text)).join('');
    return linked.length > max ? text : linked;
  };
}

/** The same value with names instead of ids in all its texts. What this member can't see keeps its id. */
export async function named<T>(env: Env, member: Member, value: T): Promise<T> {
  const text = JSON.stringify(value);
  if (!/<[@#]\d/.test(text)) return value;
  const list = await known(env, member);
  const ids = new Map([...byName(list).values()].map((m) => [m.id, m.sign + m.name]));
  return JSON.parse(text, (_, v) => (typeof v === 'string' ? v.replace(/<[@#](\d+)>/g, (link, id) => ids.get(id) ?? link) : v));
}
