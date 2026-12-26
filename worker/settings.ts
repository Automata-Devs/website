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

type Action = { type: number; metadata?: { channel_id?: string; duration_seconds?: number } };
type Rule = { id: string; name: string; trigger_type: number; enabled: boolean; exempt_roles: string[]; trigger_metadata: { keyword_filter?: string[]; presets?: number[]; mention_total_limit?: number }; actions: Action[] };
const WORDS = 'Automata Devs: blocked words';
const INVITES = 'Automata Devs: invites';
const LINKS = 'Automata Devs: scam links';
const SECRETS = 'Automata Devs: leaked secrets';
const BAIT = 'Automata Devs: profile bait';
/** Discord reads these as Rust does, at most 10 per rule and 260 characters each. \w also means letters of other alphabets there, and repeating it is too big for Discord. */
export const patterns = {
  links: [
    // discordnitro.com, but not discord.gift or discordapp.com
    '(?i)\\b(?:discord|dlscord|steam|roblox)-?(?:free-?)?(?:nitro|gifts?|giveaways?|promo|robux)s?\\.[a-z]{2,}',
    '(?i)\\b(?:dlscord|dlsc0rd|disc0rd|dicsord|discrod|diiscord|disscord|discorcl|steamcomnunity|steamcommunlty|steamcornmunity|stearncommunity|steancommunity|rob1ox|robiox|rolbox)[a-z0-9-]*\\.[a-z]{2,}',
    '(?i)free\\s+(?:discord\\s+)?nitro\\b[\\s\\S]*https?://',
    '(?i)\\[[^\\]\\n]*(?:https?://|discord\\.(?:com|gg|gift)|steamcommunity\\.com|roblox\\.com)[^\\]\\n]*\\]\\(<?https?://',
  ],
  secrets: [
    '\\b[MNO][A-Za-z0-9_-]{23,27}\\.[A-Za-z0-9_-]{6}\\.[A-Za-z0-9_-]{27}',
    '(?i)discord(?:app)?\\.com/api/(?:v[0-9]+/)?webhooks/[0-9]+/[A-Za-z0-9_-]{30}',
    '\\b(?:gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{50}|AKIA[0-9A-Z]{16}\\b)',
    '-----BEGIN [A-Z ]*PRIVATE KEY-----',
  ],
  // "# Check my bi0" in every channel, with an invite to an NSFW server in the bio. Bots can't read bios, so the lure is what gets caught.
  bait: [
    '(?i)\\b(?:check|see|look|peep|view|read|visit|open|click)\\s*(?:out\\s*)?(?:at\\s*|on\\s*)?(?:my|ma|mai|mi|mah)\\s*(?:b[^a-z0-9\\s]?[i1!l|y][^a-z0-9\\s]?[o0]|pr[o0]f[i1!l]le|about\\s*me|pfp)\\b',
    '(?i)\\b(?:links?|invites?|servers?|nudes?|n[s5]fw|leaks?|onlyfans)\\s+(?:is\\s+|are\\s+)?in\\s+(?:my\\s+|the\\s+)?(?:b[i1!l|][o0]|pr[o0]f[i1!l]le|pfp)\\b',
    '(?i)\\b(?:b[i1!l|][o0]|pr[o0]f[i1!l]le)\\s*(?:for|4)\\s*(?:nudes?|n[s5]fw|links?|invites?|servers?|leaks?|free|more)\\b',
  ],
};
/** Names that are an ad for another server or for sexual content. */
const PROFILES = ['*discord.gg/*', '*discord.com/invite/*', '*nsfw*', '*onlyfans*', '*nudes*', '*porn*', '*hentai*', '18+'];
const LOGGERS = ['*grabify.link*', '*iplogger.org*', '*iplogger.com*', '*2no.co/*', '*yip.su/*'];
const rulesOf = (env: Env) => discord<Rule[]>(env, 'GET', `/guilds/${env.GUILD_ID}/auto-moderation/rules`);

const serverValues = (guild: Guild): Settings['server'] => ({
  name: guild.name, description: guild.description ?? '', verification: String(guild.verification_level), filter: String(guild.explicit_content_filter),
  notifications: String(guild.default_message_notifications), system: guild.system_channel_id ?? '', afk: guild.afk_channel_id ?? '',
});

function automodValues(rules: Rule[], saved: Settings['automod']): Settings['automod'] {
  const on = (type: number, name?: string) => rules.find((r) => r.enabled && r.trigger_type === type && (!name || r.name === name));
  const words = on(1, WORDS), invites = on(1, INVITES), spam = on(3), links = on(1, LINKS), secrets = on(1, SECRETS), bait = on(1, BAIT), presets = on(4), mentions = on(5), profiles = on(6);
  const any = words ?? invites ?? links ?? secrets ?? bait ?? spam ?? presets ?? mentions;
  return {
    spam: !!spam, invites: !!invites, links: !!links, secrets: !!secrets, bait: !!bait, profiles: !!profiles, presets: (presets?.trigger_metadata.presets ?? []).map(String), words: words?.trigger_metadata.keyword_filter ?? [],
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
    { type: 1, name: LINKS, on: next.links, trigger_metadata: { keyword_filter: LOGGERS, regex_patterns: patterns.links } },
    { type: 1, name: SECRETS, on: next.secrets, trigger_metadata: { regex_patterns: patterns.secrets } },
    { type: 1, name: BAIT, on: next.bait, trigger_metadata: { regex_patterns: patterns.bait }, extra: [{ type: 3, metadata: { duration_seconds: 3600 } }] },
    // Discord checks names when someone joins or changes them, and only allows its own action here
    { type: 6, name: 'Automata Devs: member profiles', on: next.profiles, trigger_metadata: { keyword_filter: PROFILES }, only: [{ type: 4 }], event: 2 },
    { type: 3, name: 'Automata Devs: spam', on: next.spam, trigger_metadata: {} },
    { type: 4, name: 'Automata Devs: known words', on: next.presets.length > 0, trigger_metadata: { presets: next.presets.map(Number) } },
    { type: 5, name: 'Automata Devs: mentions', on: next.mentions > 0, trigger_metadata: { mention_total_limit: next.mentions, mention_raid_protection_enabled: true } },
  ];
  for (const { type, name, on, trigger_metadata, extra = [], only, event = 1 } of wanted as { type: number; name: string; on: boolean; trigger_metadata: object; extra?: Action[]; only?: Action[]; event?: number }[]) {
    // Discord allows one rule for spam, known words and mentions, so a rule staff made by hand is changed and not doubled
    const rule = rules.find((r) => r.trigger_type === type && (type !== 1 || r.name === name));
    const path = `/guilds/${env.GUILD_ID}/auto-moderation/rules`;
    if (!on) {
      if (rule?.enabled) await discord(env, 'PATCH', `${path}/${rule.id}`, { enabled: false }, reason);
      continue;
    }
    const kept = rule?.actions.filter((a) => a.type > 2 && !extra.some((e) => e.type === a.type)) ?? [];
    const actions = only ?? [{ type: 1 }, ...(next.channel ? [{ type: 2, metadata: { channel_id: next.channel } }] : []), ...extra, ...kept];
    const body = { enabled: true, trigger_metadata, actions, exempt_roles: next.roles };
    if (rule) await discord(env, 'PATCH', `${path}/${rule.id}`, body, reason);
    else await discord(env, 'POST', path, { ...body, name, event_type: event, trigger_type: type }, reason);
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
    const joins = (id === 'welcome' && as<'welcome'>().on) || (id === 'log' && as<'log'>().on && as<'log'>().events.includes('members')) || (id === 'security' && as<'security'>().on && (as<'security'>().raid > 0 || as<'security'>().age > 0));
    if (joins && !(await membersIntent(env, true))) return { error: 'Discord doesn’t tell the bot who joins yet. Switch on Server Members Intent on the Bot page of the Discord Developer Portal, then save again.' };
    const reads = (id === 'tickets' && as<'tickets'>().on && as<'tickets'>().ai) || (id === 'security' && as<'security'>().on && (as<'security'>().spam || as<'security'>().ai));
    if (reads && !(await contentIntent(env))) return { error: 'Discord doesn’t let the bot read messages yet. Switch on Message Content Intent on the Bot page of the Discord Developer Portal, then save again.' };
  } catch (error) {
    return { error: explain(error) };
  }
  await writeStored(env, id, values, user);
  // It's saved now. If Discord is slow, the run every 15 minutes finishes this
  await refresh(env, await readSettings(env)).catch((error) => console.error(error));
  return { ok: true };
}
