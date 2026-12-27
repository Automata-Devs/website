import { access, all, own, panels, places, publicSite, siteFeatures, wrongFormat } from '../src/lib/dashboard.ts';
import { check } from '../src/lib/settings.ts';
import { siteDefaults } from '../src/lib/website.ts';
import { audit, auditLog, changes, readable } from './audit.ts';
import { sentence } from './bot/kit.ts';
import { mayAsk } from './bot/leave.ts';
import { postPanel } from './bot/panels.ts';
import { channelsOf, discord, guildOf, memberOf, permission } from './discord.ts';
import { linker, named } from './mentions.ts';
import { messages, postMessage } from './messages.ts';
import { savedPrefs } from './preferences.ts';
import { ready } from './schema.ts';
import { readServer, readSettings, readStored, saveSettings, writeStored } from './settings.ts';
import { analytics, answersOf, appeals, chatOf, applications, bansOf, casesOf, leave, members, perform } from './team.ts';

const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

/** What the website shows. When the database can't answer, visitors get the defaults. */
export async function readSite(env) {
  try {
    const stored = await readStored(env, siteFeatures);
    const listed = stored.projects;
    // A list saved before these projects existed still names only the earlier ones. Show the new ones too.
    const earlier = ['team-chat', 'keykeep', 'cogwright', 'refract'];
    if (listed.shown.every((slug) => earlier.includes(slug))) listed.shown = [...listed.shown, 'nova-ai', 'github-releases'];
    // Status lines that were the old default, including the ones saved on the live site, follow the new default.
    const before = {
      keykeep: ['Still a 0.x test version. Keep the backup codes of your accounts somewhere safe outside the app.', 'Still an early test version. Keep the backup codes of your accounts somewhere safe outside the app.'],
      cogwright: ['You run it yourself. There is no public bot to invite, and the licence asks for our written permission first.'],
      refract: ['Still in development. You can join the waitlist.'],
    };
    for (const [slug, lines] of Object.entries(before)) if (lines.includes(listed[slug])) listed[slug] = siteDefaults.projects[slug];
    return publicSite(stored);
  } catch (error) {
    console.error('website settings', error);
    return siteDefaults;
  }
}

// Asked from Discord on every request, so a role someone lost stops working at once.
async function enter(env, me) {
  if (!me) return { error: 'signin', status: 401 };
  const [member, guild, stored] = await Promise.all([
    memberOf(env, me.id).catch((error) => { if (error.status !== 404) throw error; }),
    guildOf(env, true),
    readStored(env, [access]),
  ]);
  if (!member) return { error: 'join', status: 403 };
  // Everyone has the role with the ID of the server.
  const roles = [env.GUILD_ID, ...member.roles];
  const admin = guild.owner_id === me.id || guild.roles.some((r) => roles.includes(r.id) && BigInt(r.permissions) & permission.admin);
  const given = [...places, 'website', 'bot', 'server'];
  const areas = admin ? [...given, 'access'] : given.filter((area) => stored.access[area].some((id) => member.roles.includes(id)));
  const asker = { guild, member, access: stored.access };
  return { guild, user: { id: me.id, name: member.user.username, admin }, areas, asker, staff: mayAsk(asker), ...(!areas.length && { error: 'access', status: 403 }) };
}

/** Tells the website who is signed in and whether to show them the way to the dashboard. It guards nothing: every request there is checked again. */
export async function mayOpen(env, me) {
  if (!me) return json({ name: null, picture: null, open: false });
  // Sessions from before pictures were kept show one of Discord's standard pictures until the next sign-in.
  const picture = `/mentions/picture/${me.id}/${me.avatar ?? Number((BigInt(me.id) >> 22n) % 6n)}`;
  try {
    await ready(env);
    const [entered, saved] = await Promise.all([
      enter(env, me).catch((error) => { console.error('dashboard access', error); return { error: 'failed' }; }),
      savedPrefs(env, me.id),
    ]);
    const { error, staff } = entered;
    return json({ id: me.id, name: me.name, shown: saved.display || me.name, picture, open: !error || !!staff, look: saved.look, motion: saved.motion, size: saved.size, space: saved.space, links: saved.links, named: saved.named, clock: saved.clock, contrast: saved.contrast, width: saved.width, start: saved.start, confirm: saved.confirm });
  } catch (error) {
    console.error('dashboard access', error);
    return json({ name: me.name, shown: me.name, picture, open: false, look: 'cream', motion: 'device', size: 'normal', space: 'normal', links: 'always', named: false, clock: '24', contrast: 'normal', width: 'normal', start: 'overview', confirm: true });
  }
}

async function show(_, env, me) {
  await ready(env);
  const { error, status, guild, user, areas, asker, staff } = await enter(env, me);
  // Staff without any part still get in, for their own leave, and are told nothing else about the server.
  if (error && staff) return json({ user, areas, staff, server: { name: guild.name, members: guild.approximate_member_count, online: guild.approximate_presence_count, roles: [], channels: [] }, values: {}, waiting: {}, log: [] });
  if (error) return json({ error, name: me?.name ?? null }, status);
  const [channels, values, bot, server, waiting, log] = await Promise.all([
    channelsOf(env),
    readStored(env, own),
    readSettings(env),
    areas.includes('server') ? readServer(env) : {},
    env.DB.prepare("SELECT (SELECT count(*) FROM applications WHERE decision IS NULL) AS applications, (SELECT count(*) FROM leaves WHERE status = 'open') AS leave, (SELECT count(*) FROM appeals WHERE status = 'open') AS appeals, (SELECT count(*) FROM support_chats c WHERE c.status = 'open' AND c.claimed_by IS NULL AND EXISTS (SELECT 1 FROM support_steps s WHERE s.chat_id = c.id AND s.kind = 'staff')) AS support").first(),
    env.DB.prepare('SELECT id, at, name, area, feature, fields FROM dashboard_log WHERE area IN (SELECT value FROM json_each(?)) ORDER BY id DESC LIMIT 20').bind(JSON.stringify(areas)).all(),
  ]);
  const { error: serverError, ...live } = server;
  const visible = all.filter(({ area }) => areas.includes(area)).map(({ id }) => id);
  return json({
    user, areas, staff,
    server: {
      name: guild.name, members: guild.approximate_member_count, online: guild.approximate_presence_count,
      // Nobody can hand out the role for everyone or one that belongs to a bot.
      roles: guild.roles.filter((r) => r.id !== env.GUILD_ID && !r.managed).sort((a, b) => b.position - a.position).map(({ id, name }) => ({ id, name })),
      channels: channels.map(({ id, name, type }) => ({ id, name, type })),
    },
    values: await named(env, asker.member, Object.fromEntries(Object.entries({ ...values, ...bot, ...live }).filter(([id]) => visible.includes(id)))),
    serverError,
    waiting: Object.fromEntries(Object.entries(waiting).filter(([area]) => areas.includes(area))),
    log: (await readable(env, asker.member, log.results)).map((entry) => ({ ...entry, fields: entry.fields.map((field) => (Array.isArray(field) ? field[0] : field)) })),
  });
}

const pageOf = (params) => Math.max(0, Number.parseInt(params.get('page'), 10) || 0);
// The people and the numbers, each only for who may see that part.
const pages = {
  applications: (env, asker, params) => (params.has('chat') ? chatOf(env, asker, params.get('chat')) : params.has('id') ? answersOf(env, asker, params.get('id')) : applications(env, asker, pageOf(params))),
  leave: (env, asker, params) => leave(env, asker, pageOf(params)),
  appeals: (env, asker, params) => appeals(env, asker, pageOf(params)),
  members: (env, asker, params) => (params.has('id') ? casesOf(env, asker, params.get('id')) : params.has('banned') ? bansOf(env, asker) : members(env, asker)),
  messages: (env, asker) => messages(env, asker),
  analytics: (env, asker) => analytics(env, asker),
  audit: (env, asker, params) => auditLog(env, asker.member, { page: pageOf(params), name: params.get('name') ?? '', area: params.get('area') ?? '' }),
};
async function look(request, env, me) {
  const { pathname, searchParams } = new URL(request.url);
  const place = pathname.split('/')[2];
  await ready(env);
  const { error, status, areas, asker } = await enter(env, me);
  if (error) return json({ error }, status);
  if (!areas.includes(place)) return json({ error: 'access' }, 403);
  try {
    return json(await pages[place](env, asker, searchParams));
  } catch (failed) {
    return json({ error: sentence(failed) }, 502);
  }
}

// Does something with a member or an application.
async function handle(env, sent, me) {
  await ready(env);
  const { error, status, areas, asker } = await enter(env, me);
  if (error) return json({ error }, status);
  const done = await perform(env, asker, Object(sent), areas);
  if (done.error) return json({ error: done.error }, done.status ?? 400);
  // Typing in a chat is no change
  if (done.log) await audit(env, asker.member.user, done.log.area, done.log.feature, done.log.field);
  return json({ ok: true, text: done.text, ...(done.scans && { scans: done.scans }) });
}

// Posts something as the bot. It comes as a form, because it can have a picture.
async function write(env, sent, me) {
  if (!sent) return json({ error: 'failed' }, 400);
  await ready(env);
  const { error, status, areas, asker } = await enter(env, me);
  if (error) return json({ error }, status);
  if (!areas.includes('messages')) return json({ error: 'access' }, 403);
  const done = await postMessage(env, asker, sent);
  if (done.error) return json({ error: done.error }, 400);
  await audit(env, asker.member.user, 'messages', 'Messages', done.log);
  return json({ url: done.url });
}

// Everything all kinds of change have in common: who asks, how often and for what.
async function change(request, env, me) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return json({ error: 'This request came from another website.' }, 403);
  if (!me) return json({ error: 'signin' }, 401);
  if (!(await env.SAVE_LIMIT.limit({ key: me.id })).success) return json({ error: 'That was a lot of changes in a short time. Wait a minute and try again.' }, 429);
  const message = new URL(request.url).pathname === '/dashboard/messages';
  if (!(Number(request.headers.get('content-length') ?? NaN) <= (message ? 10.5e6 : 262144))) return json({ error: message ? 'Use a picture of at most 10 MB.' : 'That is too much text.' }, 413);
  if (message) return write(env, await request.formData().catch(() => null), me);
  const sent = await request.json().catch(() => null);
  if (new URL(request.url).pathname === '/dashboard/act') return handle(env, sent, me);
  const feature = all.find(({ id }) => id === sent?.feature);
  if (!feature) return json({ error: 'This setting doesn’t exist.' }, 400);
  const { error, status, guild, user, areas, asker } = await enter(env, me);
  if (error) return json({ error }, status);
  if (!areas.includes(feature.area)) return json({ error: 'access' }, 403);
  return new URL(request.url).pathname === '/dashboard/post' ? post(env, feature, sent.channel, asker.member.user) : save(env, feature, Object(sent.values), guild, user, asker.member);
}

// Puts the ticket button or the role menu in a channel.
async function post(env, feature, channel, user) {
  if (!panels.includes(feature.id)) return json({ error: 'There is nothing to post for this.' }, 400);
  // The bot could write anywhere it is, so only channels of our own server count.
  const channels = await discord(env, 'GET', `/guilds/${env.GUILD_ID}/channels`);
  if (!channels.some(({ id }) => id === channel)) return json({ error: 'Choose a channel first.' }, 400);
  const posted = await postPanel(env, feature.id, channel);
  if (posted.error) return json(posted, 400);
  await audit(env, user, feature.area, feature.id, `Posted it in <#${channel}>`);
  return json(posted);
}

// Only fields that end up in a Discord message have mentions.
const withMentions = (fields, values, link) => Object.fromEntries(Object.entries(Object(values)).map(([id, value]) => {
  const field = fields.find((f) => f.id === id);
  if (field?.mentions && typeof value === 'string') return [id, link(value)];
  return [id, field?.type === 'rows' && Array.isArray(value) ? value.map((row) => withMentions(field.columns, row, link)) : value];
}));

async function save(env, feature, typed, guild, user, member) {
  const mentions = JSON.stringify(feature.fields).includes('"mentions"');
  const sent = mentions ? withMentions(feature.fields, typed, await linker(env, member, typed)) : typed;
  const fields = feature.fields.filter(({ id }) => Object.hasOwn(sent, id));
  if (!fields.length) return json({ error: 'There is nothing to save.' }, 400);
  const mine = own.includes(feature);
  const current = await (mine ? readStored(env, [feature]) : feature.area === 'server' ? readServer(env) : readSettings(env));
  if (current.error) return json({ error: current.error }, 502);
  // Only what this person changed, so two people can work on different settings of one feature.
  const checked = check(feature.fields, { ...current[feature.id], ...Object.fromEntries(fields.map(({ id }) => [id, sent[id]])) });
  const wrong = checked.error ?? (mine ? wrongFormat(feature.fields, checked.values) : undefined);
  if (wrong) return json({ error: wrong }, 400);
  const { values } = checked;
  // The role with the ID of the server is everyone, and that must never open the dashboard.
  if (feature === access) for (const area in values) values[area] = values[area].filter((id) => id !== env.GUILD_ID && guild.roles.some((r) => r.id === id));

  const saved = mine ? await writeStored(env, feature.id, values, user) : await saveSettings(env, feature.id, values, user);
  if (saved?.error) return json({ error: saved.error }, 400);
  await audit(env, member.user, feature.area, feature.id, ...changes(feature, current[feature.id], values));
  return json({ values: await named(env, member, values).catch(() => values) });
}

/** The dashboard's addresses: /dashboard/settings, /dashboard/post, /dashboard/act and one for each of the pages above. */
export const dashboard = (request, env, me) => ({ GET: new URL(request.url).pathname === '/dashboard/settings' ? show : look, POST: change }[request.method]?.(request, request.method === 'GET' ? { ...env, KEEP: new Map() } : env, me) ?? Promise.resolve(new Response('Method not allowed', { status: 405 }))).catch((error) => {
  console.error(error);
  return json({ error: 'failed' }, 502);
});
