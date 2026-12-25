import { check, defaults, features, type Feature, type FeatureId, type Settings, type Value } from '../src/lib/settings.ts';
import { site } from '../src/lib/site.ts';
import { discord, DiscordError, guildOf, unsafe, type Guild } from './discord.ts';
import type { Env } from './env.ts';
import { ready } from './schema.ts';
import { contentIntent, membersIntent, refresh } from './bot/sync.ts';

type Values = Record<string, Value>;
type Person = { id: string; name?: string };
export type Result = { ok: true } | { error: string };

/** The saved values of any list of features. What was never saved, or no longer fits its field, gets the default. */
export async function readStored(env: Pick<Env, 'DB'>, list: readonly Feature[]): Promise<Record<string, Values>> {
  await ready(env);
  const { results } = await env.DB.prepare('SELECT id, value FROM settings').all<{ id: string; value: string }>();
  const saved = new Map(results.map((row) => [row.id, JSON.parse(row.value) as Values]));
  return Object.fromEntries(list.map((feature) => {
    const values = defaults(feature);
    for (const field of feature.fields) {
      const result = check([field], saved.get(feature.id));
      if ('values' in result) Object.assign(values, result.values);
    }
    return [feature.id, values];
  }));
}

/** Saves values that were already checked. */
export async function writeStored(env: Pick<Env, 'DB'>, id: string, values: Values, user: Person) {
  await ready(env);
  await env.DB.prepare('INSERT INTO settings (id, value, updated_by, updated_at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (id) DO UPDATE SET value = ?2, updated_by = ?3, updated_at = ?4')
    .bind(id, JSON.stringify(values), user.id, Date.now()).run();
}

/** The bot's settings. The server's own settings come from readServer, because Discord holds those. */
export async function readSettings(env: Pick<Env, 'DB' | 'CHANNEL_ID'>): Promise<Settings> {
  const settings = (await readStored(env, features)) as unknown as Settings;
  settings.applications.channel ||= env.CHANNEL_ID;
  return settings;
}

type Rule = { id: string; name: string; trigger_type: number; enabled: boolean; exempt_roles: string[]; trigger_metadata: { keyword_filter?: string[]; presets?: number[]; mention_total_limit?: number }; actions: { type: number; metadata?: { channel_id?: string } }[] };
const WORDS = 'Automata Devs: blocked words';
const INVITES = 'Automata Devs: invites';
const rulesOf = (env: Env) => discord<Rule[]>(env, 'GET', `/guilds/${env.GUILD_ID}/auto-moderation/rules`);

const serverValues = (guild: Guild): Settings['server'] => ({
  name: guild.name, description: guild.description ?? '', verification: String(guild.verification_level), filter: String(guild.explicit_content_filter),
  notifications: String(guild.default_message_notifications), system: guild.system_channel_id ?? '', afk: guild.afk_channel_id ?? '',
});

function automodValues(rules: Rule[], saved: Settings['automod']): Settings['automod'] {
  const on = (type: number, name?: string) => rules.find((r) => r.enabled && r.trigger_type === type && (!name || r.name === name));
  const words = on(1, WORDS), invites = on(1, INVITES), spam = on(3), presets = on(4), mentions = on(5);
  const any = words ?? invites ?? spam ?? presets ?? mentions;
  return {
    spam: !!spam, invites: !!invites, presets: (presets?.trigger_metadata.presets ?? []).map(String), words: words?.trigger_metadata.keyword_filter ?? [],
    mentions: mentions?.trigger_metadata.mention_total_limit ?? 0,
    channel: any ? any.actions.find((a) => a.type === 2)?.metadata?.channel_id ?? '' : saved.channel, roles: any?.exempt_roles ?? saved.roles,
  };
}

/** What Discord said, as something the person can act on. */
function explain(error: unknown) {
  console.error(error);
  if (error instanceof DiscordError && [401, 403].includes(error.status)) return 'Discord didn’t allow this. Give the bot the Manage Server and Manage Roles permissions, and move its role above the roles it should give.';
  if (error instanceof DiscordError && error.status === 400) return 'Discord didn’t accept one of these values. Nothing was saved.';
  return 'Discord didn’t answer. Try again in a minute.';
}

/** The settings that live in Discord itself. */
export async function readServer(env: Env): Promise<Pick<Settings, 'server' | 'automod'> | { error: string }> {
  try {
    const [settings, guild, rules] = await Promise.all([readSettings(env), guildOf(env), rulesOf(env)]);
    return { server: serverValues(guild), automod: automodValues(rules, settings.automod) };
  } catch (error) {
    return { error: explain(error) };
  }
}

async function saveServer(env: Env, next: Settings['server'], reason: string): Promise<string | undefined> {
  const guild = await guildOf(env);
  const now = serverValues(guild);
  if (next.description !== now.description && !guild.features.includes('COMMUNITY')) return 'Description: Discord only allows this in a Community server. Switch on Community in Discord’s server settings first.';
  const names = { name: 'name', description: 'description', verification: 'verification_level', filter: 'explicit_content_filter', notifications: 'default_message_notifications', system: 'system_channel_id', afk: 'afk_channel_id' } as const;
  const levels = ['verification', 'filter', 'notifications'];
  const change = Object.fromEntries((Object.keys(names) as (keyof typeof names)[]).filter((key) => next[key] !== now[key])
    .map((key) => [names[key], levels.includes(key) ? Number(next[key]) : next[key] || null]));
  if (Object.keys(change).length) await discord(env, 'PATCH', `/guilds/${env.GUILD_ID}`, change, reason);
}

async function saveAutomod(env: Env, next: Settings['automod'], reason: string) {
  const rules = await rulesOf(env);
  const invite = site.discord.split('/').pop();
  const wanted = [
    { type: 1, name: WORDS, on: next.words.length > 0, trigger_metadata: { keyword_filter: next.words } },
    { type: 1, name: INVITES, on: next.invites, trigger_metadata: { keyword_filter: ['*discord.gg/*', '*discord.com/invite/*'], allow_list: [`*discord.gg/${invite}*`, `*discord.com/invite/${invite}*`] } },
    { type: 3, name: 'Automata Devs: spam', on: next.spam, trigger_metadata: {} },
    { type: 4, name: 'Automata Devs: known words', on: next.presets.length > 0, trigger_metadata: { presets: next.presets.map(Number) } },
    { type: 5, name: 'Automata Devs: mentions', on: next.mentions > 0, trigger_metadata: { mention_total_limit: next.mentions } },
  ];
  for (const { type, name, on, trigger_metadata } of wanted) {
    // Discord allows one rule for spam, known words and mentions, so a rule staff made by hand is changed and not doubled
    const rule = rules.find((r) => r.trigger_type === type && (type !== 1 || r.name === name));
    const path = `/guilds/${env.GUILD_ID}/auto-moderation/rules`;
    if (!on) {
      if (rule?.enabled) await discord(env, 'PATCH', `${path}/${rule.id}`, { enabled: false }, reason);
      continue;
    }
    const actions = [{ type: 1 }, ...(next.channel ? [{ type: 2, metadata: { channel_id: next.channel } }] : []), ...(rule?.actions.filter((a) => a.type > 2) ?? [])];
    const body = { enabled: true, trigger_metadata, actions, exempt_roles: next.roles };
    if (rule) await discord(env, 'PATCH', `${path}/${rule.id}`, body, reason);
    else await discord(env, 'POST', path, { ...body, name, event_type: 1, trigger_type: type }, reason);
  }
}

/** Checks and saves one feature, and changes what has to change in Discord. The error is a sentence for the person. */
export async function saveSettings(env: Env, id: string, sent: unknown, user: Person): Promise<Result> {
  const feature: Feature | undefined = features.find((f) => f.id === id);
  if (!feature) return { error: 'This setting doesn’t exist.' };
  const checked = check(feature.fields, sent);
  if ('error' in checked) return checked;
  const values = checked.values;
  const reason = `Settings changed by ${user.name ?? user.id}`;
  try {
    const as = <K extends FeatureId>() => values as unknown as Settings[K];
    if (id === 'server') {
      const error = await saveServer(env, as<'server'>(), reason);
      return error ? { error } : { ok: true };
    }
    if (id === 'automod') await saveAutomod(env, as<'automod'>(), reason);
    const gives = id === 'welcome' ? as<'welcome'>().roles : id === 'levels' ? as<'levels'>().rewards.map((r) => r.role) : id === 'rolemenu' ? as<'rolemenu'>().roles.map((r) => r.role) : [];
    if (gives.length) {
      const [why] = (await unsafe(env, gives)).values();
      if (why) return { error: why.replaceAll('**', '') };
    }
    const joins = (id === 'welcome' && as<'welcome'>().on) || (id === 'log' && as<'log'>().on && as<'log'>().events.includes('members'));
    if (joins && !(await membersIntent(env, true))) return { error: 'Discord doesn’t tell the bot who joins yet. Switch on Server Members Intent on the Bot page of the Discord Developer Portal, then save again.' };
    if (id === 'tickets' && as<'tickets'>().on && as<'tickets'>().ai && !(await contentIntent(env))) return { error: 'Discord doesn’t let the bot read messages yet. Switch on Message Content Intent on the Bot page of the Discord Developer Portal, then save again.' };
  } catch (error) {
    return { error: explain(error) };
  }
  await writeStored(env, id, values, user);
  // It's saved now. If Discord is slow, the run every 15 minutes finishes this
  await refresh(env, await readSettings(env)).catch((error) => console.error(error));
  return { ok: true };
}
