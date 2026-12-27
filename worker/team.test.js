// What staff see and do with people on the dashboard. Discord and the database are stand-ins.
import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { addDays, kinds, reach, today } from '../src/lib/leave.ts';
import worker from './index.js';
import { ready } from './schema.ts';
import { writeStored } from './settings.ts';
import { database } from './stand-in.js';
import { countMembers } from './team.ts';

const site = 'https://site.test';
const id = (n) => String(1564206080894967000n + BigInt(n));
const [G, BOT, STAFF] = [id(1), id(2), id(9)];
const ROLE = { helper: id(20), mod: id(21), bot: id(22), high: id(23), admin: id(24), team: id(25), banner: id(26) };
const WHO = { owner: id(3), mod: id(4), ann: id(5), helper: id(6), boss: id(7) };
let env, calls, members, posts, dms, waits, intent, bans, refuse;

beforeEach(async () => {
  const limit = { limit: async () => ({ success: true }) };
  env = { ...database(), SIGNIN_LIMIT: limit, SUBMIT_LIMIT: limit, SAVE_LIMIT: limit, SIGNING_SECRET: 'test', DISCORD_BOT_TOKEN: 'bot', GUILD_ID: G, CHANNEL_ID: STAFF, DISCORD_CLIENT_ID: BOT, ORIGIN: site, ASSETS: { fetch: async () => new Response('404') } };
  members = { [BOT]: [ROLE.bot], [WHO.owner]: [], [WHO.mod]: [ROLE.mod], [WHO.ann]: [], [WHO.helper]: [ROLE.helper], [WHO.boss]: [ROLE.high] };
  calls = []; posts = []; dms = []; waits = []; intent = true; bans = {}; refuse = false;
  const nameOf = (user) => Object.keys(WHO).find((n) => WHO[n] === user) ?? 'gone';
  const person = (user) => ({ user: { id: user, username: nameOf(user), bot: user === BOT }, roles: members[user], joined_at: new Date().toISOString() });
  mock.method(globalThis, 'fetch', async (input, init = {}) => {
    const url = new URL(input), path = url.pathname.replace('/api/v10', ''), method = init.method ?? 'GET';
    if (path === '/turnstile/v0/siteverify') return Response.json({ success: init.body.get('response') === 'person' });
    if (path === '/oauth2/token') return Response.json({ access_token: init.body.get('code') });
    if (path === '/users/@me') return Response.json({ id: WHO[init.headers.authorization.replace('Bearer ', '')], username: init.headers.authorization.replace('Bearer ', '') });
    if (method === 'GET') {
      if (path.endsWith('/bans')) return Response.json(Object.keys(bans).map((user) => ({ reason: 'By hand', user: { id: user, username: nameOf(user) } })));
      if (path.includes('/bans/')) { const by = bans[path.split('/').at(-1)]; return by ? Response.json({ reason: 'By hand' }) : Response.json({}, { status: 404 }); }
      if (path.endsWith('/audit-logs')) return Response.json({ audit_log_entries: Object.entries(bans).map(([target_id, user_id]) => ({ id: String(BigInt(Date.now() - 1420070400000) << 22n), user_id, target_id })) });
      if (path === '/applications/@me') return Response.json({ flags: 0 });
      if (path.endsWith('/channels') || path.endsWith('/rules')) return Response.json([]);
      if (path === `/guilds/${G}/members`) return intent ? Response.json(Object.keys(members).map(person)) : Response.json({ code: 50001 }, { status: 403 });
      const [, user] = path.match(/\/members\/(\d+)$/) ?? [];
      if (user) return members[user] ? Response.json(person(user)) : Response.json({}, { status: 404 });
      if (path === `/users/${id(77)}`) return Response.json({}, { status: 404 });
      if (path.startsWith('/users/')) return Response.json({ id: path.slice(7), username: nameOf(path.slice(7)) });
      if (path === `/channels/${STAFF}/messages`) return Response.json(posts);
      if (path === `/channels/${id(99)}/messages`) return Response.json(dms);
      if (path.startsWith(`/channels/${id(99)}/messages/`)) { const m = dms.find((d) => d.id === path.split('/').at(-1)); return m ? Response.json(m) : Response.json({}, { status: 404 }); }
      if (path === `/guilds/${G}`) return Response.json({ id: G, name: 'Server', owner_id: WHO.owner, features: [], approximate_member_count: 5, approximate_presence_count: 2, roles: [
        { id: G, name: '@everyone', permissions: '0', position: 0 }, { id: ROLE.helper, name: 'Helper', permissions: '0', position: 1 },
        { id: ROLE.team, name: 'Automata Staff', permissions: '0', position: 2 }, { id: ROLE.mod, name: 'Moderator', permissions: String((1n << 1n) | (1n << 28n) | (1n << 40n)), position: 5 }, { id: ROLE.bot, name: 'Bot', permissions: '0', position: 8, managed: true },
        { id: ROLE.high, name: 'Boss', permissions: '0', position: 9 }, { id: ROLE.admin, name: 'Admin', permissions: '8', position: 2 }, { id: ROLE.banner, name: 'Automata Team', permissions: '0', position: 12 }] });
    }
    if (refuse && path.includes('/bans/')) return Response.json({}, { status: 403 });
    calls.push({ method, path, body: init.body && JSON.parse(init.body) });
    if (path === '/applications/@me') return Response.json({}, { status: 400 });
    return method === 'DELETE' || method === 'PUT' ? new Response(null, { status: 204 }) : Response.json({ id: id(99), channel_id: 'dm' });
  });
  await ready(env);
  await writeStored(env, 'access', { website: [], bot: [], server: [], applications: [ROLE.helper], members: [ROLE.mod], analytics: [], staff: [] }, { id: WHO.owner });
});

const call = (path, { cookie = '', ...init } = {}) => worker.fetch(new Request(site + path, { ...init, headers: { cookie, ...init.headers } }), env, { waitUntil: (work) => waits.push(work) });
const value = (response, name) => response.headers.getSetCookie().map((c) => c.split(';')[0]).find((c) => c.startsWith(`${name}=`));
async function pass(who) {
  const login = await call('/login?to=dashboard');
  return value(await call(`/callback?code=${who}&state=${new URL(login.headers.get('location')).searchParams.get('state')}`, { cookie: value(login, '__Host-apply') }), '__Host-me');
}
const see = async (who, page) => { const response = await call(`/dashboard/${page}`, { cookie: who && await pass(who) }); return { status: response.status, ...(await response.json()) }; };
async function act(who, action, headers = {}) {
  const body = JSON.stringify(action);
  const response = await call('/dashboard/act', { method: 'POST', body, cookie: who && await pass(who), headers: { origin: site, 'content-length': String(body.length), ...headers } });
  return { status: response.status, ...(await response.json()) };
}
const did = (method, end) => calls.some((c) => c.method === method && c.path.endsWith(end));
const apply = (key, user, name) => {
  env.db.exec(`INSERT INTO applications (id, user_id) VALUES ('${key}', '${user}')`);
  const post = String(BigInt(Date.now() - 1420070400000) << 22n | BigInt(posts.length));
  posts.unshift({ id: post, author: { id: BOT }, embeds: [{ title: name, description: `User ID: ${user}`, fields: [{ name: 'Role', value: 'Moderator' }] }] });
  return post;
};

test('each part is only for who may see it', async () => {
  assert.equal((await see('', 'members')).status, 401);
  for (const page of ['applications', 'members', 'analytics']) {
    assert.equal((await see('ann', page)).status, 403, page);
    assert.equal((await see('owner', page)).status, 200, page);
  }
  assert.equal((await see('helper', 'applications')).status, 200);
  assert.equal((await see('helper', 'applications?id=x')).status, 502);
  assert.equal((await see('helper', 'members')).status, 403);
  assert.equal((await see('mod', 'applications?id=x')).status, 403);
  assert.equal((await act('helper', { do: 'kick', user: WHO.ann })).status, 403);
  assert.equal((await act('owner', { do: 'kick', user: WHO.ann }, { origin: 'https://evil.test' })).status, 403);
  assert.equal(calls.filter((c) => c.method === 'DELETE').length, 0);
});

test('the list says who is staff, by the chosen roles or by what roles can do', async () => {
  const staff = async () => (await see('owner', 'members')).members.filter((m) => m.staff).map((m) => m.name);
  assert.deepEqual(await staff(), ['mod', 'owner']);
  await writeStored(env, 'access', { staff: [ROLE.helper] }, { id: WHO.owner });
  assert.deepEqual(await staff(), ['helper']);
  intent = false;
  assert.match((await see('owner', 'members')).error, /Server Members Intent/);
  assert.equal((await see('owner', 'analytics')).staff, null);
});

test('someone can only do what their roles in Discord allow', async () => {
  const { can, give } = await see('mod', 'members');
  assert.deepEqual(can, { decide: false, approve: false, roles: true, timeout: true, kick: true, ban: false, fire: false });
  assert.deepEqual(give, [ROLE.helper, ROLE.team]);
  assert.match((await act('mod', { do: 'ban', user: WHO.ann })).error, /don’t allow/);
  assert.match((await act('mod', { do: 'give', user: WHO.ann, role: ROLE.high })).error, /below your own/);
  assert.match((await act('mod', { do: 'give', user: WHO.mod, role: ROLE.admin })).error, /below your own/);
  assert.match((await act('mod', { do: 'give', user: WHO.mod, role: ROLE.mod })).error, /below your own/);
  assert.match((await act('mod', { do: 'kick', user: WHO.boss })).error, /as high as yours/);
  assert.match((await act('mod', { do: 'kick', user: WHO.owner })).error, /owner/);
  assert.match((await act('mod', { do: 'kick', user: WHO.mod })).error, /yourself/);
  assert.match((await act('mod', { do: 'kick', user: '../channels' })).error, /Choose a member/);
  assert.match((await act('mod', { do: 'constructor', user: WHO.ann })).error, /don’t know/);
  assert.equal(calls.filter((c) => c.method !== 'POST').length, 0);
});

test('roles, warnings, timeouts and kicks work and are in the log', async () => {
  assert.equal((await act('mod', { do: 'give', user: WHO.ann, role: ROLE.helper })).text, 'ann now has Helper.');
  assert.ok(did('PUT', `/members/${WHO.ann}/roles/${ROLE.helper}`));
  assert.match((await act('mod', { do: 'warn', user: WHO.ann })).error, /Write why/);
  const { text } = await act('mod', { do: 'warn', user: WHO.ann, reason: 'Spam' });
  assert.match(text, /^Case 1 ann is warned\. That’s warning 1 in 30 days\.$/);
  assert.match((await act('mod', { do: 'timeout', user: WHO.ann, minutes: 0 })).error, /1 minute/);
  assert.match((await act('mod', { do: 'timeout', user: WHO.ann, minutes: 60 })).text, /ann is timed out until \d{4}-/);
  assert.match((await act('mod', { do: 'kick', user: WHO.ann })).text, /ann is kicked/);
  assert.ok(did('DELETE', `/members/${WHO.ann}`));
  assert.deepEqual((await see('mod', `members?id=${WHO.ann}`)).cases.map((c) => [c.kind, c.by]), [['kick', 'mod'], ['timeout', 'mod'], ['warn', 'mod']]);
  const { log } = await see('owner', 'settings');
  assert.deepEqual(log[0].fields, ['Kicked ann']);
});

test('a ban can end by itself, also hits someone outside the server, and can be lifted', async () => {
  const ban = { do: 'ban', user: WHO.ann };
  for (const minutes of [0, 1.5, 525601, 'soon', null]) assert.match((await act('owner', { ...ban, minutes })).error, /1 minute to 1 year/);
  assert.match((await act('owner', { ...ban, wipe: 5 })).error, /which messages/);
  assert.match((await act('owner', { ...ban, user: id(77) })).error, /doesn’t know anyone/);
  assert.match((await act('owner', { do: 'kick', user: id(50) })).error, /aren’t in the server/);
  assert.equal(calls.length, 0);

  assert.match((await act('owner', { ...ban, minutes: 1440, wipe: 24, reason: 'Spam' })).text, /ann is banned until \d{4}-/);
  assert.equal(calls.find((c) => c.method === 'PUT').body.delete_message_seconds, 86400);
  delete members[WHO.ann];
  bans[WHO.ann] = WHO.owner;
  const [shown] = (await see('owner', 'members?banned')).bans;
  assert.deepEqual([shown.name, shown.reason], ['ann', 'By hand']);
  assert.ok(Math.abs(shown.until - Date.now() - 86400e3) < 60e3);

  assert.match((await act('owner', { ...ban, user: id(50) })).text, /gone is banned\./);
  // Moderators here can't ban
  assert.match((await see('mod', 'members?banned')).error, /Ban Members/);
  assert.equal((await act('mod', { do: 'unban', user: WHO.ann })).status, 403);
  assert.match((await act('owner', { do: 'unban', user: WHO.ann, reason: 'Sorry' })).text, /ann is unbanned\./);
  assert.ok(did('DELETE', `/bans/${WHO.ann}`));
  assert.equal(env.db.prepare("SELECT count(*) AS n FROM jobs WHERE kind = 'unban'").get().n, 0);
  assert.deepEqual((await see('owner', `members?id=${WHO.ann}`)).cases.map((c) => [c.kind, c.by]), [['unban', 'owner'], ['ban', 'owner']]);
});

test('deleting a case needs Manage Server and the right member', async () => {
  await act('mod', { do: 'warn', user: WHO.ann, reason: 'Spam' });
  assert.equal((await act('mod', { do: 'forget', user: WHO.ann, case: 1 })).status, 403);
  assert.match((await act('owner', { do: 'forget', user: WHO.helper, case: 1 })).error, /no longer exists/);
  assert.equal((await act('owner', { do: 'forget', user: WHO.ann, case: 1 })).text, 'Deleted case 1 of ann.');
  assert.deepEqual((await see('mod', `members?id=${WHO.ann}`)).cases, []);
});

test('applications: the answers come from the staff channel, and a decision there or here counts once', async () => {
  const post = apply('a', WHO.ann, 'ann'); apply('b', WHO.boss, 'boss');
  const { applications } = await see('helper', 'applications');
  assert.deepEqual(applications.map((a) => a.name).sort(), ['ann', 'boss']);
  assert.deepEqual((await see('helper', 'applications?id=a')).answers, [{ name: 'Role', value: 'Moderator' }]);
  assert.deepEqual((await see('helper', 'applications?id=a')).files, []);
  posts.find((p) => p.id === post).attachments = [{ id: '1', filename: 'cv.pdf', size: 5, url: 'https://cdn.discordapp.com/cv.pdf?ex=1' }];
  assert.deepEqual((await see('helper', 'applications?id=a')).files, [{ name: 'cv.pdf', size: 5, url: 'https://cdn.discordapp.com/cv.pdf?ex=1' }]);
  assert.equal((await act('helper', { do: 'deny', application: 'a', again: true })).status, 403);
  assert.match((await act('owner', { do: 'approve', application: 'a' })).error, /Choose a role/);
  assert.match((await act('owner', { do: 'approve', application: 'a', role: ROLE.high })).error, /above my own role/);
  assert.equal((await act('owner', { do: 'approve', application: 'a', role: ROLE.mod })).text, 'Approved as Moderator.');
  assert.ok(did('PUT', `/members/${WHO.ann}/roles/${ROLE.mod}`));
  const edited = calls.find((c) => c.method === 'PATCH' && c.path.endsWith(`/messages/${post}`));
  assert.deepEqual(edited.body.components, []);
  assert.ok(!('attachments' in edited.body)); // Discord would remove the files
  assert.equal(edited.body.embeds[0].title, 'ann');
  assert.match((await act('owner', { do: 'deny', application: 'a', again: true })).error, /already decided/);
  assert.equal((await act('owner', { do: 'deny', application: 'b', again: false })).text, 'Denied, and they can’t apply again.');
  members[WHO.ann] = [ROLE.mod];
  assert.match((await act('owner', { do: 'fire', user: WHO.ann, again: true })).text, /ann is off the team/);
  assert.deepEqual((await see('owner', 'analytics')).decisions, { blacklisted: 1, fired: 1 });
});

test('staff ask an applicant questions as the bot and see the answers from their DMs', async () => {
  apply('a', WHO.ann, 'ann');
  const at = (ms) => String(BigInt(Date.now() + ms - 1420070400000) << 22n);
  assert.equal((await act('helper', { do: 'ask', application: 'a', text: 'Why us?' })).status, 403);
  assert.match((await act('owner', { do: 'ask', application: 'a', text: '  ' })).error, /Write a question/);
  assert.equal((await act('owner', { do: 'ask', application: 'gone', text: 'Hi' })).error, 'This application no longer exists.');
  assert.equal((await act('owner', { do: 'ask', application: 'a', text: 'Why us?' })).text, 'Sent. Their answer shows up here.');
  const sent = calls.find((c) => c.method === 'POST' && c.path === `/channels/${id(99)}/messages`);
  assert.match(sent.body.content, /\nWhy us\?\n/);
  assert.deepEqual(sent.body.allowed_mentions, { parse: [] });
  // Newest first, like Discord. Before the application and the bot's other DMs don't belong in the chat
  dms = [
    { id: at(3000), author: { id: WHO.ann }, content: 'I like bots', attachments: [{ filename: 'bot.png', url: 'https://cdn.discordapp.com/bot.png' }] },
    { id: at(2000), author: { id: BOT }, content: sent.body.content },
    { id: at(1000), author: { id: BOT }, content: 'We’ve received your application', components: [] },
    { id: at(-3600e3), author: { id: WHO.ann }, content: 'Old message' },
  ];
  const helper = await see('helper', 'applications?chat=a');
  assert.equal(helper.can, false);
  const { messages, name, can } = await see('owner', 'applications?chat=a');
  assert.equal(name, 'ann');
  assert.equal(can, true);
  const chat = await see('owner', 'applications?chat=a');
  assert.match(chat.typing, /^[0-9a-f]{18}$/);
  assert.ok(!chat.typing.includes(WHO.ann));
  assert.equal(chat.faces.them, `https://cdn.discordapp.com/embed/avatars/${Number((BigInt(WHO.ann) >> 22n) % 6n)}.png`);

  // A reply points at their message, a reaction goes on it, and only a question can be changed
  assert.equal((await act('owner', { do: 'ask', application: 'a', text: 'Which bots?', reply: dms[0].id })).text, 'Sent. Their answer shows up here.');
  assert.deepEqual(calls.findLast((c) => c.method === 'POST' && c.path === `/channels/${id(99)}/messages`).body.message_reference, { message_id: dms[0].id, fail_if_not_exists: false });
  assert.equal((await act('owner', { do: 'react', application: 'a', message: dms[0].id, emoji: '👀', on: true })).ok, true);
  assert.ok(did('PUT', `/channels/${id(99)}/messages/${dms[0].id}/reactions/${encodeURIComponent('👀')}/@me`));
  assert.match((await act('owner', { do: 'react', application: 'a', message: dms[0].id, emoji: '💩', on: true })).error, /gone/);
  assert.match((await act('owner', { do: 'edit', application: 'a', message: dms[0].id, text: 'Mine now' })).error, /already gone/);
  assert.equal((await act('owner', { do: 'edit', application: 'a', message: dms[1].id, text: 'Why Automata Devs?' })).text, 'Changed. They see the new text.');
  assert.match(calls.findLast((c) => c.method === 'PATCH').body.content, /\nWhy Automata Devs\?\n/);
  assert.deepEqual(messages.map(({ mine, text, files }) => ({ mine, text, files })), [
    { mine: true, text: 'Why us?', files: [] },
    { mine: false, text: 'I like bots', files: [{ name: 'bot.png', url: 'https://cdn.discordapp.com/bot.png', image: false }] },
  ]);
  assert.ok(env.db.prepare("SELECT 1 FROM dashboard_log WHERE fields LIKE '%Asked ann a question%'").get());

  // Typing shows in Discord, not in the log
  const logged = env.db.prepare('SELECT count(*) AS n FROM dashboard_log').get().n;
  assert.equal((await act('owner', { do: 'typing', application: 'a' })).ok, true);
  assert.ok(did('POST', `/channels/${id(99)}/typing`));
  assert.equal(env.db.prepare('SELECT count(*) AS n FROM dashboard_log').get().n, logged);

  // Only a question from the dashboard can be taken back
  const [, question, card] = dms.map((m) => m.id);
  assert.match((await act('owner', { do: 'unsend', application: 'a', message: card })).error, /already gone/);
  const back = await act('owner', { do: 'unsend', application: 'a', message: question });
  assert.equal(back.text, 'Taken back. They no longer see it.');
  assert.ok(did('DELETE', `/channels/${id(99)}/messages/${question}`));

  // Closing tells them, and nobody can ask until it is open again
  assert.match((await act('owner', { do: 'close', application: 'a' })).text, /^Closed/);
  const closing = calls.findLast((c) => c.method === 'POST' && c.path === `/channels/${id(99)}/messages`).body;
  const note = closing.content;
  assert.equal(closing.embeds[0].title, 'Chat summary');
  assert.equal(closing.embeds[0].fields.find((f) => f.name === 'Handled by').value, 'owner');
  assert.equal(closing.components[0].components.length, 5);
  assert.equal(env.db.prepare('SELECT closed_by FROM chat_closes').get().closed_by, WHO.owner);
  const shut = at(4000);
  dms.unshift({ id: shut, author: { id: BOT }, content: note });
  env.db.exec(`UPDATE chat_closes SET message_id = '${shut}'; UPDATE chat_questions SET message_id = '${question}'`); // the stand-in gives every message the same id
  const closed = await see('owner', 'applications?chat=a');
  assert.equal(closed.closed, true);
  assert.deepEqual(closed.messages.at(-1).closed, { by: 'owner', rating: null });
  assert.ok(closed.messages.some((m) => m.mine && !m.event && m.by === 'owner'));
  assert.deepEqual(closed.messages.at(-1), { id: shut, mine: true, event: 'closed', text: '', at: closed.messages.at(-1).at, files: [], reactions: [], closed: closed.messages.at(-1).closed });
  assert.match((await act('owner', { do: 'ask', application: 'a', text: 'One more?' })).error, /closed/);
  await act('owner', { do: 'open', application: 'a' });
  dms.unshift({ id: at(5000), author: { id: BOT }, content: calls.findLast((c) => c.method === 'POST' && c.path === `/channels/${id(99)}/messages`).body.content });
  assert.equal((await see('owner', 'applications?chat=a')).closed, false);
  assert.equal((await act('owner', { do: 'ask', application: 'a', text: 'One more?' })).text, 'Sent. Their answer shows up here.');
});

test('removing an application deletes it, takes the role back and lets them apply again', async () => {
  const post = apply('a', WHO.ann, 'ann');
  env.db.exec(`UPDATE applications SET decision = 'approved', role = 'Boss', role_id = '${ROLE.high}'`);
  assert.equal((await act('helper', { do: 'remove', application: 'a' })).status, 403);
  // Manage Server alone, without the right to take the role
  await writeStored(env, 'access', { applications: [ROLE.mod] }, { id: WHO.owner });
  assert.match((await act('mod', { do: 'remove', application: 'a' })).error, /don’t allow/);
  assert.equal((await act('owner', { do: 'remove', application: 'gone' })).error, 'This application no longer exists.');
  assert.equal(env.db.prepare('SELECT count(*) AS n FROM applications').get().n, 1);
  assert.ok(!did('DELETE', ''));
  // An answer from another time belongs to another application
  posts.push({ ...posts[0], id: String(BigInt(Date.now() + 3600e3 - 1420070400000) << 22n) });
  assert.equal((await act('owner', { do: 'remove', application: 'a' })).text, 'Removed the application of ann. They no longer have Boss. They can apply again.');
  assert.ok(did('DELETE', `/members/${WHO.ann}/roles/${ROLE.high}`));
  assert.ok(did('DELETE', `/messages/${post}`));
  assert.equal((await (await call('/staff/me', { cookie: await pass('ann') })).json()).application, null);
  assert.equal((await call('/apply', { cookie: await pass('ann') })).headers.get('location'), '/staff/form');
  // Someone who was blocked can apply again too, without a message
  apply('b', WHO.helper, 'helper');
  env.db.exec("UPDATE applications SET decision = 'blacklisted'");
  const before = calls.filter((c) => c.method === 'POST').length;
  await act('owner', { do: 'remove', application: 'b' });
  assert.equal(calls.filter((c) => c.method === 'POST').length, before);
});

test('analytics count visits and members per day', async () => {
  await call('/site.json'); await call('/site.json');
  await Promise.all(waits);
  await countMembers(env);
  const { days, members: now, staff, since } = await see('owner', 'analytics');
  assert.equal(days.length, 90);
  assert.deepEqual(days.at(-1), { day: since, members: 5, visits: 2, joined: 5, applied: 0 });
  assert.deepEqual([now, staff], [5, 2]);
});

async function outsider(who) {
  const login = await call('/login?to=/appeals');
  const back = await call(`/callback?code=${who}&state=${new URL(login.headers.get('location')).searchParams.get('state')}`, { cookie: value(login, '__Host-apply') });
  assert.equal(back.headers.get('location'), '/appeals');
  return value(back, '__Host-me');
}
const mine = async (cookie) => (await call('/appeals/me', { cookie })).json();
const appeal = async (cookie, sent, headers = {}) => {
  const body = JSON.stringify(sent);
  return (await call('/appeals/send', { method: 'POST', body, cookie, headers: { origin: site, 'content-length': String(body.length), ...headers } })).json();
};

test('someone who was banned by hand can sign in to appeal, once, and to nothing else', async () => {
  delete members[WHO.ann];
  bans[WHO.ann] = WHO.owner;
  const ann = await outsider('ann');
  assert.equal((await call('/apply', { cookie: ann })).headers.get('location'), '/staff?problem=join');
  assert.equal((await call('/dashboard/settings', { cookie: ann })).status, 403);
  assert.deepEqual(await mine(''), { name: null, cases: [] });
  await mine(ann);
  const { name, cases } = await mine(ann);
  assert.deepEqual([name, cases.length, cases[0].kind, cases[0].by, cases[0].reason, cases[0].appeal], ['ann', 1, 'ban', 'owner', 'By hand', null]);

  const good = { id: cases[0].id, text: ' It wasn’t me ', check: 'person' };
  assert.equal((await appeal('', good)).error, 'signin');
  assert.equal((await appeal(ann, good, { origin: 'https://evil.test' })).error, 'failed');
  for (const bad of [{ ...good, text: ' ' }, { ...good, text: 'x'.repeat(1501) }, { ...good, id: '1' }]) assert.equal((await appeal(ann, bad)).error, 'answers');
  for (const bad of [{ ...good, check: 'bot' }, { ...good, check: undefined }, null]) assert.equal((await appeal(ann, bad)).error, 'check');
  // Someone else's case
  assert.equal((await appeal(await pass('mod'), good)).error, 'appealed');
  assert.deepEqual(await appeal(ann, good), { ok: true });
  assert.equal((await appeal(ann, good)).error, 'appealed');
  assert.deepEqual((await mine(await pass('mod'))).cases, []);
  assert.equal((await mine(ann)).cases[0].appeal.text, 'It wasn’t me');
  assert.ok(did('POST', `/channels/${STAFF}/messages`));
});

test('an accepted appeal lifts the ban, and nothing is decided when Discord refuses', async () => {
  delete members[WHO.ann];
  bans[WHO.ann] = WHO.owner;
  const ann = await outsider('ann');
  await appeal(ann, { id: (await mine(ann)).cases[0].id, text: 'Sorry', check: 'person' });
  assert.equal((await see('mod', 'appeals')).status, 403);
  await writeStored(env, 'access', { appeals: [ROLE.mod] }, { id: WHO.owner });
  const seen = (await see('mod', 'appeals')).appeals[0];
  assert.deepEqual([seen.name, seen.case.by, seen.can], ['ann', 'owner', false]);
  const accept = { do: 'appeal', appeal: seen.id, accept: true, reason: 'Fair' };
  assert.equal((await act('helper', accept)).status, 403);
  // Moderators here can't ban
  assert.match((await act('mod', accept)).error, /need the permission/);
  refuse = true;
  assert.ok((await act('owner', accept)).error);
  assert.equal((await mine(ann)).cases[0].appeal.status, 'open');
  refuse = false;
  assert.match((await act('owner', accept)).text, /^The appeal of ann is accepted\. They’re no longer banned\./);
  assert.ok(did('DELETE', `/bans/${WHO.ann}`));
  delete bans[WHO.ann];
  const [done] = (await mine(ann)).cases;
  assert.deepEqual([done.appeal.status, done.appeal.answer], ['accepted', 'Fair']);
  assert.match((await act('owner', { ...accept, accept: false })).error, /already decided/);
  assert.equal((await see('owner', 'appeals')).appeals[0].decider, 'owner');
});

test('mentions in an appeal are saved as ids and shown as names, also to someone outside the server', async () => {
  env.db.exec(`INSERT INTO cases (user_id, kind, reason, moderator_id, at) VALUES ('${WHO.ann}', 'kick', 'Rude to <@${WHO.mod}>', '${WHO.owner}', 1)`);
  assert.deepEqual(await appeal(await pass('ann'), { id: 1, text: 'Ask @helper', check: 'person' }), { ok: true });
  assert.equal(env.db.prepare('SELECT text FROM appeals').get().text, `Ask <@${WHO.helper}>`);
  assert.equal((await see('owner', 'appeals')).appeals[0].text, 'Ask @helper');
  delete members[WHO.ann];
  const [shown] = (await mine(await outsider('ann'))).cases;
  assert.deepEqual([shown.reason, shown.appeal.text], ['Rude to @mod', 'Ask @helper']);
});

test('leave on the dashboard: staff who can open nothing else can ask, and the owner decides', async () => {
  const post = async (path, who, sent, headers = {}) => {
    const body = JSON.stringify(sent);
    const response = await call(`/leave/${path}`, { method: 'POST', body, cookie: who && await pass(who), headers: { origin: site, 'content-length': String(body.length), ...headers } });
    return (await response.json());
  };
  const me = async (who) => (await call('/leave/me', { cookie: who && await pass(who) })).json();
  const good = { starts: today(), ends: addDays(today(), 6), kind: kinds[1], reach: reach[1], text: ' Ask @ann ', check: 'person' };
  await writeStored(env, 'access', { staff: [ROLE.helper] }, { id: WHO.owner });
  const panel = await see('helper', 'settings');
  assert.deepEqual([panel.staff, panel.areas], [true, []]);
  assert.equal((await see('ann', 'settings')).error, 'access');
  assert.equal((await call('/leave')).headers.get('location'), '/dashboard#my-leave');
  assert.deepEqual(await me(''), { error: 'signin' });
  assert.deepEqual(await me('ann'), { error: 'access' });
  assert.deepEqual(await me('helper'), { on: true, leave: [] });

  assert.equal((await post('send', '', good)).error, 'signin');
  assert.equal((await post('send', 'ann', good)).error, 'staff');
  assert.equal((await post('send', 'helper', good, { origin: 'https://evil.test' })).error, 'failed');
  assert.equal((await post('send', 'helper', { ...good, check: 'bot' })).error, 'check');
  for (const bad of [{ starts: 'soon' }, { ends: addDays(today(), -1) }, { kind: 'x' }, { reach: null }, { text: 'x'.repeat(1001) }]) assert.equal((await post('send', 'helper', { ...good, ...bad })).error, 'answers');
  assert.deepEqual(await post('send', 'helper', good), { ok: true });
  assert.equal((await post('send', 'helper', good)).error, 'open');
  assert.ok(did('POST', `/channels/${STAFF}/messages`));
  const [mine] = (await me('helper')).leave;
  assert.deepEqual([mine.text, mine.status], ['Ask @ann', 'open']);
  assert.equal((await post('withdraw', 'owner', { id: mine.id })).error, 'decided');
  assert.deepEqual(await post('withdraw', 'helper', { id: mine.id }), { ok: true });
  assert.ok(did('DELETE', `/messages/${id(99)}`));
  await post('send', 'helper', good);

  const { id: leave } = (await me('helper')).leave[0];
  assert.equal((await see('mod', 'leave')).status, 403);
  assert.equal((await act('mod', { do: 'leave', leave, approve: true })).status, 403);
  const [seen] = (await see('owner', 'leave')).leave;
  assert.deepEqual([seen.name, seen.can, seen.text], ['helper', true, 'Ask @ann']);
  assert.match((await act('owner', { do: 'leave', leave, approve: true, reason: 'Good luck' })).text, /^The leave of helper is approved\./);
  const [done] = (await me('helper')).leave;
  assert.deepEqual([done.status, done.answer], ['approved', 'Good luck']);
  assert.equal((await post('withdraw', 'helper', { id: leave })).error, 'decided');
  assert.match((await act('owner', { do: 'leave', leave, approve: false })).error, /already decided/);
  await writeStored(env, 'leave', { on: false, channel: '' }, { id: WHO.owner });
  assert.equal((await post('send', 'helper', good)).error, 'closed');
  assert.equal((await me('helper')).on, false);
});

test('the About page lists staff once, under their highest team role, and nothing more', async () => {
  globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
  await writeStored(env, 'access', { website: [], bot: [], server: [], applications: [], members: [], analytics: [], staff: [ROLE.team] }, { id: WHO.owner });
  Object.assign(members, { [WHO.mod]: [ROLE.team, ROLE.mod], [WHO.ann]: [ROLE.team, ROLE.mod, ROLE.helper], [WHO.helper]: [ROLE.team, ROLE.banner], [WHO.owner]: [ROLE.high, ROLE.mod, ROLE.banner], [WHO.boss]: [ROLE.helper] });
  const response = await call('/team.json');
  assert.equal(response.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
  const groups = await response.json();
  // Helper is a role other members have too. Automata Staff and Automata Team are not headings, even when they sit above every other role.
  assert.deepEqual(groups.map((g) => [g.role, g.people.map((p) => p.name)]), [['Boss', ['owner']], ['Moderator', ['ann', 'mod']]]);
  assert.deepEqual(Object.keys(groups[0].people[0]).sort(), ['id', 'name', 'picture', 'roles', 'username']);
  assert.deepEqual(groups[0].people[0].roles, ['Boss', 'Moderator']);
  assert.deepEqual(groups.find((g) => g.role === 'Moderator').people.find((p) => p.name === 'ann').roles, ['Moderator']);
  assert.match(groups[0].people[0].picture, /^\/mentions\/picture\/\d+\/[0-5]$/);
  await env.DB.prepare('INSERT INTO user_settings (user_id, display, pronouns, look, motion, listed, messages, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(WHO.ann, 'Ann', 'she/her', 'cream', 'device', 1, 1, 1).run();
  await env.DB.prepare('INSERT INTO user_settings (user_id, display, pronouns, look, motion, listed, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(WHO.helper, '', '', 'cream', 'device', 0, 1).run();
  const chosen = await (await call('/team.json')).json();
  assert.deepEqual(chosen.map((g) => [g.role, g.people.map((p) => p.name)]), [['Boss', ['owner']], ['Moderator', ['Ann', 'mod']]]);
  const ann = chosen.find((g) => g.role === 'Moderator').people.find((p) => p.name === 'Ann');
  assert.equal(ann.pronouns, 'she/her');
  assert.equal(ann.messages, true);
  assert.equal(chosen.find((g) => g.role === 'Moderator').people.find((p) => p.name === 'mod').messages, undefined);
  await env.DB.prepare('INSERT INTO applications (id, user_id) VALUES (?, ?)').bind('rated', WHO.helper).run();
  await env.DB.prepare('INSERT INTO chat_closes (message_id, application_id, closed_by, rating, at) VALUES (?, ?, ?, ?, ?)').bind('m1', 'rated', WHO.mod, 5, 1).run();
  await env.DB.prepare('INSERT INTO tickets (user_id, topic, claimed_by, rating, status, at) VALUES (?, ?, ?, ?, ?, ?)').bind(WHO.ann, 'Question', WHO.mod, 4, 'closed', 1).run();
  const rated = await (await call('/team.json')).json();
  const mod = rated.find((g) => g.role === 'Moderator').people.find((p) => p.name === 'mod');
  assert.equal(mod.rating, 4.5);
  assert.equal(mod.ratings, 2);
  assert.equal(rated.find((g) => g.role === 'Boss').people[0].rating, undefined);
});

test('a chat on the website is only with someone who allows it, and it never goes to Discord', async () => {
  await writeStored(env, 'access', { website: [], bot: [], server: [], applications: [], members: [], analytics: [], staff: [ROLE.team] }, { id: WHO.owner });
  members[WHO.mod] = [ROLE.team, ROLE.mod];
  const send = async (cookie, body) => {
    const text = JSON.stringify(body);
    const response = await call('/talk', { method: 'POST', cookie, body: text, headers: { origin: site, 'content-length': String(text.length) } });
    return { status: response.status, ...(await response.json()) };
  };
  const read = async (cookie, query = '') => {
    const response = await call(`/talk${query}`, { cookie });
    return { status: response.status, ...(await response.json()) };
  };
  assert.equal((await send('', { with: WHO.mod, text: 'Hello' })).status, 401);
  assert.equal((await send(await pass('ann'), { with: WHO.mod, text: 'Hello' })).error, 'closed');
  await env.DB.prepare('INSERT INTO user_settings (user_id, display, pronouns, look, motion, listed, messages, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(WHO.mod, 'Mod', 'he/him', 'cream', 'device', 1, 1, 1).run();
  const hello = await send(await pass('ann'), { with: WHO.mod, text: 'Hello' });
  assert.equal(hello.ok, true);
  assert.equal(hello.line.mine, true);
  assert.equal(calls.some((c) => c.method === 'POST' && c.path.includes('/channels')), false);
  const seen = await read(await pass('ann'), `?with=${WHO.mod}`);
  assert.deepEqual(seen.lines.map((line) => line.text), ['Hello']);
  assert.equal(seen.name, 'Mod');
  assert.equal(seen.pronouns, 'he/him');
  assert.equal(seen.open, true);
  const back = await send(await pass('mod'), { with: WHO.ann, text: 'Hi there' });
  assert.equal(back.ok, true);
  const both = await read(await pass('mod'), `?with=${WHO.ann}`);
  assert.deepEqual(both.lines.map((line) => [line.mine, line.text]), [[false, 'Hello'], [true, 'Hi there']]);
  const list = await read(await pass('mod'));
  assert.deepEqual(list.talks.map((talk) => talk.name), ['ann']);
  assert.equal((await send(await pass('ann'), { with: WHO.mod, text: '   ' })).error, 'text');
  await env.DB.prepare('UPDATE user_settings SET messages = 0 WHERE user_id = ?').bind(WHO.mod).run();
  assert.equal((await send(await pass('ann'), { with: WHO.mod, text: 'Again' })).error, 'closed');
  const kept = await read(await pass('ann'), `?with=${WHO.mod}`);
  assert.equal(kept.open, false);
  assert.equal(kept.lines.length, 2);
});
