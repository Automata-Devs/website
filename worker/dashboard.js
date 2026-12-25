import { access, all, own, publicSite, siteFeatures, wrongFormat } from '../src/lib/dashboard.ts';
import { check } from '../src/lib/settings.ts';
import { siteDefaults } from '../src/lib/website.ts';
import { readServer, readSettings, readStored, saveSettings, writeStored } from './settings.ts';

const API = 'https://discord.com/api/v10';
const ADMIN = 0x8n;
const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
const ask = (env, path) => fetch(`${API}/guilds/${env.GUILD_ID}${path}`, { headers: { authorization: `Bot ${env.DISCORD_BOT_TOKEN}` }, signal: AbortSignal.timeout(6000) });
const read = async (response) => {
  if (!response.ok) throw new Error(`dashboard: Discord answered ${response.status}`);
  return response.json();
};

/** What the website shows. When the database can't answer, visitors get the defaults. */
export async function readSite(env) {
  try {
    return publicSite(await readStored(env, siteFeatures));
  } catch (error) {
    console.error('website settings', error);
    return siteDefaults;
  }
}

// Asked from Discord on every request, so a role someone lost stops working at once.
async function enter(env, me) {
  if (!me) return { error: 'signin', status: 401 };
  const [memberResponse, guild, stored] = await Promise.all([ask(env, `/members/${me.id}`), ask(env, '?with_counts=true').then(read), readStored(env, [access])]);
  if (memberResponse.status === 404) return { error: 'join', status: 403 };
  const member = await read(memberResponse);
  // Everyone has the role with the ID of the server.
  const roles = [env.GUILD_ID, ...member.roles];
  const admin = guild.owner_id === me.id || guild.roles.some((r) => roles.includes(r.id) && BigInt(r.permissions) & ADMIN);
  const areas = admin ? ['website', 'bot', 'server', 'access'] : ['website', 'bot', 'server'].filter((area) => stored.access[area].some((id) => member.roles.includes(id)));
  return areas.length ? { guild, user: { id: me.id, name: member.user.username, admin }, areas } : { error: 'access', status: 403 };
}

async function show(env, me) {
  const { error, status, guild, user, areas } = await enter(env, me);
  if (error) return json({ error, name: me?.name ?? null }, status);
  const [channels, values, bot, server, open, log] = await Promise.all([
    ask(env, '/channels').then(read),
    readStored(env, own),
    readSettings(env),
    areas.includes('server') ? readServer(env) : {},
    env.DB.prepare('SELECT count(*) AS open FROM applications WHERE decision IS NULL').first(),
    env.DB.prepare('SELECT at, name, area, feature, fields FROM dashboard_log ORDER BY id DESC LIMIT 100').all(),
  ]);
  const { error: serverError, ...discord } = server;
  const visible = all.filter(({ area }) => areas.includes(area)).map(({ id }) => id);
  return json({
    user, areas,
    server: {
      name: guild.name, members: guild.approximate_member_count, online: guild.approximate_presence_count,
      // Nobody can hand out the role for everyone or one that belongs to a bot.
      roles: guild.roles.filter((r) => r.id !== env.GUILD_ID && !r.managed).sort((a, b) => b.position - a.position).map(({ id, name }) => ({ id, name })),
      channels: channels.sort((a, b) => a.position - b.position).map(({ id, name, type }) => ({ id, name, type })),
    },
    values: Object.fromEntries(Object.entries({ ...values, ...bot, ...discord }).filter(([id]) => visible.includes(id))),
    serverError,
    open: open.open,
    log: log.results.filter(({ area }) => areas.includes(area)).slice(0, 20).map((row) => ({ ...row, fields: JSON.parse(row.fields) })),
  });
}

async function save(request, env, me) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return json({ error: 'This request came from another website.' }, 403);
  if (!me) return json({ error: 'signin' }, 401);
  if (!(await env.SAVE_LIMIT.limit({ key: me.id })).success) return json({ error: 'That was a lot of changes in a short time. Wait a minute and save again.' }, 429);
  if (!(Number(request.headers.get('content-length') ?? NaN) <= 262144)) return json({ error: 'That is too much text.' }, 413);
  const sent = await request.json().catch(() => null);
  const feature = all.find(({ id }) => id === sent?.feature);
  const fields = feature?.fields.filter(({ id }) => Object.hasOwn(Object(sent.values), id)) ?? [];
  if (!fields.length) return json({ error: 'There is nothing to save.' }, 400);

  const { error, status, guild, user, areas } = await enter(env, me);
  if (error) return json({ error }, status);
  if (!areas.includes(feature.area)) return json({ error: 'access' }, 403);

  const mine = own.includes(feature);
  const current = await (mine ? readStored(env, [feature]) : feature.area === 'server' ? readServer(env) : readSettings(env));
  if (current.error) return json({ error: current.error }, 502);
  // Only what this person changed, so two people can work on different settings of one feature.
  const checked = check(feature.fields, { ...current[feature.id], ...Object.fromEntries(fields.map(({ id }) => [id, sent.values[id]])) });
  const wrong = checked.error ?? (mine ? wrongFormat(feature.fields, checked.values) : undefined);
  if (wrong) return json({ error: wrong }, 400);
  const { values } = checked;
  // The role with the ID of the server is everyone, and that must never open the dashboard.
  if (feature === access) for (const area in values) values[area] = values[area].filter((id) => id !== env.GUILD_ID && guild.roles.some((r) => r.id === id));

  const saved = mine ? await writeStored(env, feature.id, values, user) : await saveSettings(env, feature.id, values, user);
  if (saved?.error) return json({ error: saved.error }, 400);
  // The change is made by now, so a problem with the log must not look like a failed save.
  await env.DB.batch([
    env.DB.prepare('INSERT INTO dashboard_log (user_id, name, area, feature, fields) VALUES (?, ?, ?, ?, ?)').bind(user.id, user.name, feature.area, feature.id, JSON.stringify(fields.map(({ id }) => id))),
    env.DB.prepare("DELETE FROM dashboard_log WHERE at < datetime('now', '-90 days')"),
  ]).catch((failed) => console.error('dashboard log', failed));
  return json({ values });
}

export const dashboard = (request, env, me) => (request.method === 'POST' ? save(request, env, me) : show(env, me)).catch((error) => {
  console.error(error);
  return json({ error: 'failed' }, 502);
});
