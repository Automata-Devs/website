import type { Settings } from '../../src/lib/settings.ts';
import { discord, DiscordError, membersOf, type Member } from '../discord.ts';
import type { Env } from '../env.ts';
import { Problem } from './kit.ts';
import { commandsFor } from './parts.ts';
import { emojiNames, setEmojis, uploadName } from './ui.ts';

const intent = { members: 1 << 1, moderation: 1 << 2, messages: 1 << 9, reactions: 1 << 10 };
// The app may ask who joins and leaves: approved by Discord, or switched on for a small bot.
const MEMBERS = (1 << 14) | (1 << 15);

/** Whether Discord tells the bot who joins and leaves. With `ask`, tries to switch that on. */
export async function membersIntent(env: Env, ask = false): Promise<boolean> {
  const { flags = 0 } = await discord<{ flags?: number }>(env, 'GET', '/applications/@me');
  if (flags & MEMBERS || !ask) return !!(flags & MEMBERS);
  try {
    const changed = await discord<{ flags?: number }>(env, 'PATCH', '/applications/@me', { flags: flags | (1 << 15) });
    return !!((changed.flags ?? 0) & MEMBERS);
  } catch (error) {
    if (error instanceof DiscordError) return false;
    throw error;
  }
}

/** Everyone in the server. The first time, this switches on that Discord lets the bot see them. */
export async function everyone(env: Env): Promise<Member[]> {
  try {
    return await membersOf(env);
  } catch (error) {
    if (!(error instanceof DiscordError) || error.status !== 403) throw error;
    if (!(await membersIntent(env, true))) throw new Problem('Discord doesn’t let the bot see who is in the server. Switch on “Server Members Intent” for the bot in the Discord Developer Portal, and reload this page.');
    return membersOf(env);
  }
}

/** What the connection to Discord needs: only the events that switched-on features use, and the bot's status. */
export async function connection(env: Env, s: Settings) {
  const members = s.welcome.on || (s.log.on && s.log.events.includes('members'));
  const intents = (s.levels.on ? intent.messages : 0) | (s.starboard.on ? intent.reactions : 0) | (s.log.on || s.moderation.on ? intent.moderation : 0)
    // Discord ends the connection when it isn't allowed, so check first
    | (members && (await membersIntent(env)) ? intent.members : 0);
  const { text, presence: status } = s.profile;
  return { intents, presence: { since: null, activities: text ? [{ name: 'Custom Status', type: 4, state: text }] : [], status, afk: false } };
}
export type Connection = Awaited<ReturnType<typeof connection>>;

const remember = (env: Env, key: string, value: string) => env.DB.prepare('INSERT INTO bot_state (key, value) VALUES (?1, ?2) ON CONFLICT (key) DO UPDATE SET value = ?2').bind(key, value).run();
const recall = async (env: Env, key: string) => (await env.DB.prepare('SELECT value FROM bot_state WHERE key = ?').bind(key).first<{ value: string }>())?.value;

/** Gives Discord the commands of the features that are on, when that list changed. */
async function commands(env: Env, s: Settings) {
  const body = JSON.stringify(commandsFor(s));
  if ((await recall(env, 'commands')) === body) return;
  await discord(env, 'PUT', `/applications/${env.DISCORD_CLIENT_ID}/guilds/${env.GUILD_ID}/commands`, JSON.parse(body));
  await remember(env, 'commands', body);
}

/** Uploads the website's icons as the bot's own emojis, from public/bot. */
async function emojis(env: Env) {
  const saved = JSON.parse((await recall(env, 'emojis')) ?? '{}') as Record<string, string>;
  if (emojiNames.some((name) => !saved[uploadName(name)])) {
    const { items } = await discord<{ items: { id: string; name: string }[] }>(env, 'GET', `/applications/${env.DISCORD_CLIENT_ID}/emojis`);
    for (const { id, name } of items) saved[name] = id;
    // Discord may ask for a break halfway. What is there already counts, and the next run does the rest
    try {
      for (const name of emojiNames.filter((n) => !saved[uploadName(n)])) {
        const file = await env.ASSETS.fetch(new URL(`/bot/${name}.png`, env.ORIGIN).href);
        if (!file.ok) continue;
        const image = btoa(String.fromCharCode(...new Uint8Array(await file.arrayBuffer())));
        saved[uploadName(name)] = (await discord<{ id: string }>(env, 'POST', `/applications/${env.DISCORD_CLIENT_ID}/emojis`, { name: uploadName(name), image: `data:image/png;base64,${image}` })).id;
      }
    } finally {
      await remember(env, 'emojis', JSON.stringify(saved));
    }
  }
  setEmojis(saved);
}

export async function loadEmojis(env: Env) {
  setEmojis(JSON.parse((await recall(env, 'emojis')) ?? '{}'));
}

const presence = (env: Env) => env.PRESENCE.get(env.PRESENCE.idFromName('bot'));

/** Makes the bot match its settings: connection, status and commands. Runs after a change and every 15 minutes. */
export async function refresh(env: Env, s: Settings) {
  const work = [
    connection(env, s).then((wanted) => presence(env).fetch('https://presence/wake', { method: 'POST', body: JSON.stringify(wanted) }))
      // Whatever goes wrong, the bot must come back online
      .catch((error) => { console.error('connection', error); return presence(env).fetch('https://presence/wake'); }),
    commands(env, s), emojis(env),
  ];
  for (const result of await Promise.allSettled(work)) if (result.status === 'rejected') console.error('refresh', result.reason);
}
