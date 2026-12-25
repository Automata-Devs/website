// On the website a mention is "@username" or "#channel". Discord wants an id, so this changes one into the other.
import type { Mention } from '../src/lib/mentions.ts';
import { everyone } from './bot/sync.ts';
import { discord, guildOf, permission, powers, type Channel, type Guild, type Member } from './discord.ts';
import type { Env } from './env.ts';

type Known = Mention & { id: string };
const CATEGORY = 4;

/** Whether this member sees the channel in Discord. */
function sees(guild: Guild, { user, roles }: Member, { permission_overwrites: rules = [] }: Channel) {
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
    discord<(Channel & { name: string; position: number })[]>(env, 'GET', `/guilds/${env.GUILD_ID}/channels`),
    // Channels still work when Discord doesn't show who is in the server
    everyone(env).catch((error) => { console.error('mentions', error); return []; }),
  ]);
  return [
    ...people.filter((m) => !m.user.bot).map(({ user }): Known => ({ id: user.id, sign: '@', name: user.username, ...(user.global_name && { shown: user.global_name }) })),
    ...channels.filter((c) => c.type !== CATEGORY && sees(guild, member, c)).sort((a, b) => a.position - b.position).map((c): Known => ({ id: c.id, sign: '#', name: c.name })),
  ];
}

/** What the fields on the website offer. */
export const mentions = async (env: Env, member: Member): Promise<Mention[]> => (await known(env, member)).map(({ sign, name, shown }) => ({ sign, name, shown }));

// shortcut: of two channels with the same name the upper one counts, send ids from the page when the server gets such channels
const byName = (list: Known[]) => new Map(list.toReversed().map((m) => [m.sign + m.name.toLowerCase(), m]));

/**
 * Gets what it takes to change the names in these texts into mentions. The function it returns changes one text,
 * and leaves the names in it when the text would get longer than `max`.
 */
export async function linker(env: Env, member: Member, texts: unknown) {
  const names = byName(/[@#]/.test(JSON.stringify(texts) ?? '') ? await known(env, member) : []);
  const longest = Math.max(0, ...[...names.keys()].map((name) => name.length));
  return (text: string, max = Infinity) => {
    let linked = '';
    for (let at = 0; at < text.length;) {
      let step = 1, next = text[at];
      // Not in the middle of an email or web address
      if ('@#'.includes(next) && !/[\p{L}\p{N}_/<]$/u.test(text.slice(Math.max(0, at - 2), at))) {
        for (let length = Math.min(longest, text.length - at); length > 1; length--) {
          const found = names.get(text.slice(at, at + length).toLowerCase());
          if (!found || /^(?:[\p{L}\p{N}_-]|\.\w)/u.test(text.slice(at + length, at + length + 2))) continue;
          [step, next] = [length, `<${found.sign}${found.id}>`];
          break;
        }
      }
      linked += next;
      at += step;
    }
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
