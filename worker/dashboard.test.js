// Who gets into the dashboard and what they can change. Discord and the database are stand-ins.
import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { all, wrongFormat } from '../src/lib/dashboard.ts';
import worker from './index.js';
import { database } from './stand-in.js';

const site = 'https://site.test';
const id = (n) => String(100000000000000000n + BigInt(n));
const GUILD = id(0);
const [ADMINS, HELPERS, BOT_TEAM] = [id(11), id(12), id(13)];
const names = { owner: id(1), admin: id(2), helper: id(3), bot: id(4), member: id(5), outsider: id(6) };
let env, member;

beforeEach(() => {
  const limit = { limit: async () => ({ success: true }) };
  env = {
    ...database(),
    SIGNIN_LIMIT: limit, SUBMIT_LIMIT: limit, SAVE_LIMIT: limit, SIGNING_SECRET: 'test', DISCORD_BOT_TOKEN: 'bot', GUILD_ID: GUILD, CHANNEL_ID: id(21), DISCORD_CLIENT_ID: id(30),
    ASSETS: { fetch: async () => new Response('404 page') },
  };
  member = { [names.owner]: [], [names.admin]: [ADMINS], [names.helper]: [HELPERS], [names.bot]: [BOT_TEAM], [names.member]: [] };
  mock.method(globalThis, 'fetch', async (input, init = {}) => {
    const path = String(input).replace('https://discord.com/api/v10', '');
    if (path === '/oauth2/token') return Response.json({ access_token: init.body.get('code') });
    if (path === '/users/@me') return Response.json({ id: names[init.headers.authorization.replace('Bearer ', '')] });
    const [, user] = path.match(/\/members\/(\d+)$/) ?? [];
    if (user) return member[user] ? Response.json({ user: { id: user, username: Object.keys(names).find((n) => names[n] === user) }, roles: member[user] }) : Response.json({}, { status: 404 });
    if (path.endsWith('/channels')) return Response.json([{ id: id(21), name: 'staff', type: 0, position: 0 }]);
    if (path.endsWith('/auto-moderation/rules')) return Response.json([]);
    if (path.startsWith(`/guilds/${GUILD}`)) {
      return Response.json({ id: GUILD, name: 'Server', owner_id: names.owner, features: [], approximate_member_count: 5, approximate_presence_count: 2, roles: [
        { id: GUILD, name: '@everyone', permissions: '0', position: 0 }, { id: ADMINS, name: 'Admins', permissions: '8', position: 3 },
        { id: HELPERS, name: 'Helpers', permissions: '32', position: 2 }, { id: BOT_TEAM, name: 'Bot team', permissions: '0', position: 1 },
      ] });
    }
    throw new Error(`Unexpected request to ${path}`);
  });
});

const ctx = { waitUntil: (work) => work };
const call = (path, { cookie = '', ...init } = {}) => worker.fetch(new Request(site + path, { ...init, headers: { cookie, ...init.headers } }), env, ctx);
const value = (response, name) => response.headers.getSetCookie().map((c) => c.split(';')[0]).find((c) => c.startsWith(`${name}=`));
async function signIn(code) {
  const login = await call('/login?to=dashboard');
  return call(`/callback?code=${code}&state=${new URL(login.headers.get('location')).searchParams.get('state')}`, { cookie: value(login, '__Host-apply') });
}
const pass = async (code) => value(await signIn(code), '__Host-me');
const open = (cookie) => call('/dashboard/settings', { cookie });
const save = (cookie, feature, values, headers = {}) => {
  const body = JSON.stringify({ feature, values });
  return call('/dashboard/settings', { method: 'POST', cookie, body, headers: { origin: site, 'content-length': String(body.length), ...headers } });
};
const siteJson = async () => (await call('/site.json')).json();

test('signing in for the dashboard goes back to the dashboard', async () => {
  const response = await signIn('member');
  assert.equal(response.headers.get('location'), '/dashboard');
  const outside = await signIn('outsider');
  assert.equal(outside.headers.get('location'), '/dashboard?problem=join');
  assert.equal(value(outside, '__Host-me'), undefined);
});

test('only the owner and administrators get in until they let other roles in', async () => {
  assert.equal((await open('')).status, 401);
  for (const name of ['bot', 'member']) {
    const response = await open(await pass(name));
    assert.equal(response.status, 403, name);
    assert.deepEqual(await response.json(), { error: 'access', name });
  }
  // Staff only get in for their own leave, and learn nothing about the roles and channels of the server
  const helper = await pass('helper');
  const { user, server, ...rest } = await (await open(helper)).json();
  assert.deepEqual(rest, { areas: [], staff: true, values: {}, waiting: {}, log: [] });
  assert.deepEqual([user.name, user.admin, server.roles, server.channels], ['helper', false, [], []]);
  for (const place of ['applications', 'leave', 'appeals', 'members', 'messages', 'support', 'analytics', 'audit']) assert.equal((await call(`/dashboard/${place}`, { cookie: helper })).status, 403, place);
  assert.equal((await save(helper, 'words', { intro: 'Hi' })).status, 403);
  for (const name of ['owner', 'admin']) assert.deepEqual((await (await open(await pass(name))).json()).areas, ['applications', 'leave', 'appeals', 'members', 'messages', 'support', 'analytics', 'audit', 'website', 'bot', 'server', 'access'], name);
});

test('a role opens only its own part, and nobody can let themselves in further', async () => {
  const [admin, helper, bot] = [await pass('admin'), await pass('helper'), await pass('bot')];
  assert.equal((await save(admin, 'access', { website: [HELPERS], bot: [BOT_TEAM] })).status, 200);
  const seen = await (await open(helper)).json();
  assert.deepEqual(seen.areas, ['website']);
  assert.deepEqual(Object.keys(seen.values).sort(), ['announcement', 'applications', 'links', 'projects', 'words']);
  assert.deepEqual(seen.log, []); // Who changed the access is only for administrators.
  assert.equal((await save(helper, 'welcome', { leave: true })).status, 403);
  assert.equal((await save(helper, 'server', { name: 'Mine' })).status, 403);
  assert.equal((await save(helper, 'access', { server: [HELPERS] })).status, 403);
  assert.equal((await save(bot, 'words', { intro: 'Hi' })).status, 403);
  assert.equal((await save(helper, 'words', { intro: 'Hi' })).status, 200);
});

test('a scan lets the AI read the open applications, and decides nothing', async () => {
  const asked = [];
  env.AI = { run: async (_model, { messages }) => { asked.push(messages[1].content); return { choices: [{ message: { content: JSON.stringify({ verdict: 'good', sure: 0.9, summary: 'They know the rules.' }) } }] }; } };
  const answer = globalThis.fetch;
  const snowflake = String((BigInt(Date.now() - 1420070400000) << 22n));
  mock.method(globalThis, 'fetch', async (input, init) => {
    const path = String(input);
    if (path.includes('/channels/') && path.includes('/messages')) return Response.json([{ id: snowflake, author: { id: env.DISCORD_CLIENT_ID }, embeds: [{ title: 'ann', description: 'User ID: 1', fields: [{ name: 'Role', value: 'Moderator' }, { name: 'Hours per week', value: '4-7' }] }], attachments: [] }]);
    if (/\/users\/\d+$/.test(path)) return Response.json({ id: path.split('/').pop(), username: 'ann' });
    return answer(input, init);
  });
  await env.DB.prepare("INSERT INTO applications (id, user_id, decision) VALUES ('open', '1', NULL), ('done', '2', 'denied')").run();
  const act = (cookie) => call('/dashboard/act', { method: 'POST', cookie, body: JSON.stringify({ do: 'scan' }), headers: { origin: site, 'content-type': 'application/json', 'content-length': '15' } });
  assert.equal((await act(await pass('helper'))).status, 403);
  const owner = await pass('owner');
  await save(owner, 'access', { applications: [HELPERS] });
  const scanned = await (await act(await pass('helper'))).json();
  assert.match(scanned.text, /Scanned 1 open application/);
  assert.deepEqual(scanned.scans.map(({ name, said, summary }) => ({ name, said, summary })), [{ name: 'ann', said: 'Good enough', summary: 'They know the rules.' }]);
  assert.match(asked[0], /Hours per week: 4-7/);
  assert.equal((await env.DB.prepare("SELECT decision FROM applications WHERE id = 'open'").first()).decision, null);
});

test('the overview counts what waits for a decision, only in the parts someone can open', async () => {
  await env.DB.prepare("INSERT INTO applications (id, user_id, decision) VALUES ('a', '1', NULL), ('b', '2', NULL), ('c', '3', 'denied')").run();
  const [admin, helper] = [await pass('admin'), await pass('helper')];
  assert.equal((await save(admin, 'access', { leave: [HELPERS] })).status, 200);
  await env.DB.prepare("INSERT INTO leaves (user_id, starts, ends, kind, reach, text, status, at) VALUES ('1', '', '', '', '', '', 'open', 0), ('2', '', '', '', '', '', 'approved', 0)").run();
  await env.DB.prepare("INSERT INTO appeals (case_id, user_id, text, status, at) VALUES (1, '1', '', 'open', 0), (2, '1', '', 'denied', 0)").run();
  assert.deepEqual((await (await open(admin)).json()).waiting, { applications: 2, leave: 1, appeals: 1, support: 0 });
  assert.deepEqual((await (await open(helper)).json()).waiting, { leave: 1 });
});

test('losing the role or leaving the server works at once', async () => {
  const admin = await pass('admin');
  assert.equal((await open(admin)).status, 200);
  member[names.admin] = [];
  assert.equal((await open(admin)).status, 403);
  assert.equal((await save(admin, 'words', { intro: 'Hi' })).status, 403);
  delete member[names.admin];
  assert.equal((await (await open(admin)).json()).error, 'join');
});

test('only people who can open the dashboard are shown the way to it', async () => {
  const shown = async (cookie) => (await (await call('/dashboard/access', { cookie })).json()).open;
  const [admin, helper] = [await pass('admin'), await pass('helper')];
  assert.equal(await shown(''), false);
  assert.equal(await shown(await pass('member')), false);
  // The header shows their profile picture, through our own Worker.
  assert.match((await (await call('/dashboard/access', { cookie: admin })).json()).picture, /^\/mentions\/picture\/\d+\/[0-5a-f_]+$/);
  assert.equal((await (await call('/dashboard/access', { cookie: '' })).json()).picture, null);
  assert.equal(await shown(admin), true);
  assert.equal(await shown(helper), true); // Staff, for their own leave
  await save(admin, 'access', { staff: [BOT_TEAM] });
  assert.equal(await shown(helper), false);
  await save(admin, 'access', { website: [HELPERS] });
  assert.equal(await shown(helper), true);
  delete member[names.helper];
  assert.equal(await shown(helper), false);
  mock.method(globalThis, 'fetch', async () => new Response('', { status: 500 }));
  assert.equal(await shown(admin), false);
});

test('the role of everyone never opens the dashboard', async () => {
  assert.equal((await save(await pass('admin'), 'access', { bot: [GUILD, id(99)] })).status, 200);
  assert.equal((await open(await pass('member'))).status, 403);
});

test('a website setting reaches every visitor and the log, and leaves the others alone', async () => {
  const admin = await pass('admin');
  assert.equal((await save(admin, 'announcement', { on: true, text: 'We are live' })).status, 200);
  assert.equal((await save(admin, 'announcement', { label: 'Join', href: '/join' })).status, 200);
  const answer = await siteJson();
  assert.deepEqual(answer.announcement, { on: true, text: 'We are live', label: 'Join', href: '/join' });
  assert.deepEqual(Object.keys(answer).sort(), ['announcement', 'applications', 'links', 'projects', 'words']);
  assert.equal(answer.applications.channel, undefined);
  const [last] = (await (await open(admin)).json()).log;
  assert.deepEqual([last.name, last.feature, last.fields], ['admin', 'announcement', ['label', 'href']]);
  assert.equal(last.user_id, undefined);
});

test('wrong values, other websites and unknown settings are refused', async () => {
  const admin = await pass('admin');
  for (const href of ['javascript:alert(1)', 'http://plain.test', '//evil.test', '/\\evil.test', 'data:text/html,x']) assert.equal((await save(admin, 'announcement', { href })).status, 400, href);
  assert.equal((await save(admin, 'links', { email: 'a@b.test?bcc=c@d.test' })).status, 400);
  assert.equal((await save(admin, 'links', { discord: '' })).status, 400);
  assert.equal((await save(admin, 'words', { intro: 'x'.repeat(201) })).status, 400);
  assert.equal((await save(admin, 'nothing', { on: true })).status, 400);
  assert.equal((await save(admin, 'words', { constructor: 'x' })).status, 400);
  assert.equal((await save(admin, 'words', { intro: 'Hi' }, { origin: 'https://evil.test' })).status, 403);
  assert.equal((await save('', 'words', { intro: 'Hi' })).status, 401);
});

test('a panel is posted only for the bot area, and only in a channel of our server', async () => {
  const [admin, member] = [await pass('admin'), await pass('member')];
  const post = async (cookie, feature, channel) => {
    const body = JSON.stringify({ feature, channel });
    const response = await call('/dashboard/post', { method: 'POST', cookie, body, headers: { origin: site, 'content-length': String(body.length) } });
    return [response.status, (await response.json()).error];
  };
  assert.deepEqual(await post(member, 'rolemenu', id(21)), [403, 'access']);
  assert.deepEqual(await post(admin, 'rolemenu', id(77)), [400, 'Choose a channel first.']);
  assert.equal((await post(admin, 'welcome', id(21)))[0], 400);
  assert.deepEqual(await post(admin, 'rolemenu', id(21)), [400, 'Add roles to the menu first.']);
});

test('visitors get the defaults when the database is down', async () => {
  env.DB.prepare = () => { throw new Error('down'); };
  mock.method(console, 'error', () => {});
  assert.equal((await siteJson()).applications.on, true);
});

test('every setting has its own address and a default that can be saved', () => {
  assert.equal(new Set(all.map((f) => f.id)).size, all.length);
  for (const f of all.filter(({ area }) => area === 'website')) assert.equal(wrongFormat(f.fields, Object.fromEntries(f.fields.map((x) => [x.id, x.default]))), undefined);
});

test('the audit log has old and new values, can be filtered, and is only for who may see it', async () => {
  const [admin, helper] = [await pass('admin'), await pass('helper')];
  const read = async (cookie, query = '') => { const response = await call(`/dashboard/audit${query}`, { cookie }); return { status: response.status, ...(await response.json()) }; };
  await save(admin, 'access', { website: [HELPERS] });
  await save(helper, 'words', { intro: 'Hi' });
  assert.equal((await read(helper)).status, 403);
  const { entries, names, areas, more } = await read(admin);
  assert.deepEqual(entries.map((e) => [e.name, e.feature]), [['helper', 'words'], ['admin', 'access']]);
  assert.deepEqual(entries[1].fields, [['website', [], [HELPERS]]]);
  assert.equal(entries[0].fields[0][2], 'Hi');
  assert.deepEqual([names, areas.sort(), more, entries[0].user_id], [['admin', 'helper'], ['access', 'website'], false, undefined]);
  assert.deepEqual((await read(admin, '?name=helper')).entries.length, 1);
  assert.deepEqual((await read(admin, '?name=helper&area=access')).entries, []);
  // Saving what was already there is not a change
  await save(helper, 'words', { intro: 'Hi' });
  assert.equal((await read(admin)).entries.length, 2);
  await save(admin, 'access', { audit: [HELPERS] });
  assert.equal((await read(helper)).entries.length, 3);
  env.db.prepare("INSERT INTO dashboard_log (user_id, name, area, feature, fields) VALUES ('1', 'x', 'bot', 'tickets', ?)").run(JSON.stringify([`Posted it in <#${id(21)}>`, 'Posted it in <#999999999999999999>']));
  assert.deepEqual((await read(admin)).entries[0].fields, ['Posted it in #staff', 'Posted it in a channel']);
  assert.equal((await read(admin, '?page=1')).entries.length, 0);
});

test('a saved setting is told to open dashboards, and only a page of ours can listen to that', async () => {
  const asked = [];
  env.PRESENCE = { idFromName: (name) => name, get: () => ({ fetch: async (to, init) => {
    asked.push([String(to.url ?? to), init?.body]);
    return new Response('OK');
  } }) };
  const later = [];
  const cookie = await pass('owner');
  const send = (path, init) => worker.fetch(new Request(site + path, init), env, { waitUntil: (work) => later.push(work) });
  assert.equal((await send('/dashboard/settings', { headers: { cookie } })).status, 200);
  await Promise.all(later);
  assert.deepEqual(asked, []);
  const body = JSON.stringify({ feature: 'announcement', values: { on: true, text: 'Hi' } });
  assert.equal((await send('/dashboard/settings', { method: 'POST', body, headers: { cookie, origin: site, 'content-length': String(body.length) } })).status, 200);
  await Promise.all(later);
  assert.deepEqual([...new Set(asked.map(String))], ['https://presence/news,change']);

  asked.length = 0;
  const listen = async (headers) => (await send('/live', { headers })).status;
  assert.equal(await listen({ cookie, origin: site }), 426);
  assert.equal(await listen({ cookie, origin: 'https://evil.test', upgrade: 'websocket' }), 403);
  assert.equal(await listen({ origin: site, upgrade: 'websocket' }), 401);
  assert.deepEqual(asked, []);
  assert.equal(await listen({ cookie, origin: site, upgrade: 'websocket' }), 200);
  assert.deepEqual(asked, [[`https://presence/live?user=${names.owner}`, undefined]]);
});

test('one look at the dashboard asks Discord for each thing once, and still opens when it has asked for too much', async () => {
  const cookie = await pass('owner');
  fetch.mock.resetCalls();
  const first = await (await open(cookie)).json();
  const paths = fetch.mock.calls.map((c) => String(c.arguments[0]));
  assert.equal(paths.filter((path) => path.endsWith('/channels')).length, 1);
  assert.equal(new Set(paths).size, paths.length);
  const answer = globalThis.fetch;
  mock.method(globalThis, 'fetch', async (input, init) => (String(input).endsWith('/channels') ? Response.json({}, { status: 429 }) : answer(input, init)));
  assert.deepEqual((await (await open(cookie)).json()).server, first.server);
  // Who may get in is never an old answer
  mock.method(globalThis, 'fetch', async () => Response.json({}, { status: 429 }));
  assert.equal((await open(cookie)).status, 502);
});
