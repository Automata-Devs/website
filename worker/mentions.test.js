// Mentions in the text fields: who can look up names, what they see, and what ends up in Discord. Discord and the database are stand-ins.
import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { questions, roleQuestions } from '../src/lib/application.ts';
import { quote } from './bot/ui.ts';
import worker from './index.js';
import { linker, named } from './mentions.ts';
import { database } from './stand-in.js';

const site = 'https://site.test';
const id = (n) => String(1564206080894967000n + BigInt(n));
const [G, STAFF, OWNER, ANN, HELPER, GONE] = [1, 2, 3, 4, 5, 6].map(id);
const VIEW = String(1 << 10);
const people = { [OWNER]: ['owner', []], [ANN]: ['ann.b', []], [HELPER]: ['d3v_c', [STAFF]] };
const channels = [
  { id: id(20), name: 'Projects', type: 4 },
  { id: id(21), name: 'general', type: 0 },
  { id: id(22), name: 'general-help', type: 15 },
  { id: id(23), name: 'staff', type: 0, permission_overwrites: [{ id: G, allow: '0', deny: VIEW }, { id: STAFF, allow: VIEW, deny: '0' }] },
  { id: id(24), name: 'Ann only', type: 2, permission_overwrites: [{ id: G, allow: '0', deny: VIEW }, { id: ANN, allow: VIEW, deny: '0' }] },
].map((c, position) => ({ ...c, position }));
const member = (user) => ({ user: { id: user, username: people[user][0], global_name: 'Shown' }, roles: people[user][1], joined_at: new Date().toISOString() });
let env, posts, asked;

beforeEach(() => {
  const limit = { limit: async () => ({ success: true }) };
  env = { ...database(), SIGNIN_LIMIT: limit, SUBMIT_LIMIT: limit, SAVE_LIMIT: limit, SIGNING_SECRET: 'test', DISCORD_BOT_TOKEN: 'bot', GUILD_ID: G, CHANNEL_ID: id(23), DISCORD_CLIENT_ID: id(9), ORIGIN: site };
  posts = []; asked = [];
  mock.method(globalThis, 'fetch', async (input, init = {}) => {
    const path = new URL(input).pathname.replace('/api/v10', '');
    if (path === '/turnstile/v0/siteverify') return Response.json({ success: init.body.get('response') === 'person' });
    if (path === '/oauth2/token') return Response.json({ access_token: init.body.get('code') });
    if (path === '/users/@me') return Response.json({ id: init.headers.authorization.replace('Bearer ', '') });
    if (init.method === 'POST' || init.method === 'PUT') { posts.push({ path, body: JSON.parse(init.body) }); return Response.json({ id: 'message' }); }
    asked.push(path);
    if (path === `/guilds/${G}/members`) return Response.json([...Object.keys(people).map(member), { user: { id: id(9), username: 'Our Bot', bot: true }, roles: [] }]);
    if (path === `/guilds/${G}/channels`) return Response.json(channels);
    if (path === `/guilds/${G}`) return Response.json({ id: G, owner_id: OWNER, features: [], roles: [{ id: G, name: '@everyone', permissions: VIEW, position: 0 }, { id: STAFF, name: 'Staff', permissions: '0', position: 1 }] });
    if (path.endsWith('/auto-moderation/rules')) return Response.json([]);
    const user = path.split('/').at(-1);
    return people[user] ? Response.json(member(user)) : Response.json({}, { status: 404 });
  });
});

const call = (path, { cookie = '', ...init } = {}) => worker.fetch(new Request(site + path, { ...init, headers: { cookie, ...init.headers } }), env, { waitUntil: (work) => work });
const value = (response, name) => response.headers.getSetCookie().map((c) => c.split(';')[0]).find((c) => c.startsWith(`${name}=`));
async function pass(user) {
  const login = await call('/login');
  return value(await call(`/callback?code=${user}&state=${new URL(login.headers.get('location')).searchParams.get('state')}`, { cookie: value(login, '__Host-apply') }), '__Host-me');
}
const send = async (path, user, body) => {
  const text = JSON.stringify(body);
  return call(path, { method: 'POST', cookie: await pass(user), body: text, headers: { origin: site, 'content-length': String(text.length) } });
};

test('members of the server get names, and only the channels they see in Discord', async () => {
  assert.equal((await call('/mentions')).status, 401);
  const names = async (user) => (await (await call('/mentions', { cookie: await pass(user) })).json()).map((m) => m.sign + m.name);
  const members = ['@owner', '@ann.b', '@d3v_c'], open = ['#general', '#general-help'];
  assert.deepEqual(await names(ANN), [...members, ...open, '#Ann only']);
  assert.deepEqual(await names(HELPER), [...members, ...open, '#staff']);
  assert.deepEqual(await names(OWNER), [...members, ...open, '#staff', '#Ann only']);
  const cookie = await pass(HELPER);
  const list = await (await call('/mentions', { cookie })).json();
  assert.doesNotMatch(JSON.stringify(list.filter((m) => m.sign === '#')), /\d{15}/);
  const [name, roles] = people[HELPER];
  delete people[HELPER];
  assert.equal((await call('/mentions', { cookie })).status, 403);
  people[HELPER] = [name, roles];
});

test('pictures come from Discord, and nothing else can be fetched', async () => {
  const urls = [];
  mock.method(globalThis, 'fetch', async (url) => { urls.push(url); return new Response('image', { headers: { 'content-type': 'image/png' } }); });
  const hash = 'a_' + '0'.repeat(32);
  for (const path of [`${ANN}/3`, `${ANN}/${hash}`]) assert.equal((await call(`/mentions/picture/${path}`)).status, 200);
  assert.deepEqual(urls, ['https://cdn.discordapp.com/embed/avatars/3.png', `https://cdn.discordapp.com/avatars/${ANN}/${hash}.webp?size=64`]);
  for (const path of [`${ANN}/7`, `${ANN}/..%2f..%2fx`, 'x/3', `${ANN}/${hash}/x`]) assert.equal((await call(`/mentions/picture/${path}`)).status, 404);
  assert.equal(urls.length, 2);
});

test('names become mentions, and other uses of the signs stay', async () => {
  const texts = {
    'Ask @d3v_c, or @Ann.B.': `Ask <@${HELPER}>, or <@${ANN}>.`,
    '#general-help and (#general)': `<#${id(22)}> and (<#${id(21)}>)`,
    'In #ann only.': `In <#${id(24)}>.`,
  };
  const link = await linker(env, member(ANN), Object.keys(texts));
  for (const [text, linked] of Object.entries(texts)) assert.equal(link(text), linked);
  for (const same of ['me@owner', 'a.test/#general', '@owners', '@owner.net', '#general-', '#staff', '#1 @everyone @', `<@${ANN}>`]) assert.equal(link(same), same);
  assert.equal(link('@owner @owner', 30), '@owner @owner');
  asked = [];
  assert.equal((await linker(env, member(ANN), 'Hi'))('Hi'), 'Hi');
  assert.equal(asked.length, 0);
});

test('channels are in the order of Discord, and names that differ in capitals stay apart', async () => {
  const before = channels.splice(0);
  channels.push(
    { id: id(31), name: 'General', type: 2, position: 0, parent_id: id(41) },
    { id: id(32), name: 'chat', type: 0, position: 1, parent_id: id(40) },
    { id: id(33), name: 'general', type: 0, position: 3, parent_id: id(41) },
    { id: id(34), name: 'rules', type: 0, position: 5 },
    { id: id(40), name: 'Second', type: 4, position: 2 },
    { id: id(41), name: 'First', type: 4, position: 1 },
  );
  try {
    const list = await (await call('/mentions', { cookie: await pass(ANN) })).json();
    assert.deepEqual(list.filter((m) => m.sign === '#').map(({ name, group, kind }) => [name, group, kind]), [['rules', undefined, 'text'], ['general', 'First', 'text'], ['General', 'First', 'voice'], ['chat', 'Second', 'text']]);
    const link = await linker(env, member(ANN), '#');
    assert.equal(link('#general #General #GENERAL'), `<#${id(33)}> <#${id(31)}> <#${id(33)}>`);
    const { server } = await (await call('/dashboard/settings', { cookie: await pass(OWNER) })).json();
    assert.deepEqual(server.channels.map((c) => c.name), ['rules', 'general', 'General', 'chat']);
  } finally {
    channels.splice(0, Infinity, ...before);
  }
});

test('mentions are shown as names again, except for what this member can’t see', async () => {
  const saved = [{ value: `<@${HELPER}> in <#${id(21)}>, <#${id(23)}>`, at: 1, none: null }, `<@${GONE}>`];
  assert.deepEqual(await named(env, member(ANN), saved), [{ value: `@d3v_c in #general, <#${id(23)}>`, at: 1, none: null }, `<@${GONE}>`]);
  assert.equal(quote(`<#${id(21)}> #1 *`), `> <#${id(21)}> \\#1 \\*`);
});

test('an application is posted with real mentions that notify nobody', async () => {
  const role = questions.role[0].options[0];
  const answers = {
    role, age: 'Yes', zone: 'Other', hours: '4-7', unpaid: 'yes', rules: 'yes', terms: 'yes', check: 'person',
    ...Object.fromEntries(roleQuestions(role).filter((q) => !q.optional).map((q) => [q.id, q.options?.[0] ?? 'To help'])),
    why: '@owner told me in #general, not #staff', argument: '@owner '.repeat(142),
  };
  assert.equal((await send('/submit', ANN, answers)).status, 200);
  const { body } = posts.find((p) => p.path === `/channels/${id(23)}/messages`);
  const answer = (start) => body.embeds[0].fields.find((f) => f.name.startsWith(start)).value;
  assert.equal(answer('Why'), `<@${OWNER}> told me in <#${id(21)}>, not #staff`);
  assert.equal(answer('Two'), answers.argument.trim()); // As mentions, it would be too long for Discord.
  assert.deepEqual(body.allowed_mentions, { parse: [] });
});

test('a setting is saved with ids for Discord and comes back with names', async () => {
  const save = async (feature, values) => (await (await send('/dashboard/settings', OWNER, { feature, values })).json()).values;
  const stored = (feature) => JSON.parse(env.db.prepare('SELECT value FROM settings WHERE id = ?').get(feature).value);
  assert.equal((await save('welcome', { message: 'Hi {user}, see #general' })).message, 'Hi {user}, see #general');
  assert.equal(stored('welcome').message, `Hi {user}, see <#${id(21)}>`);
  const answers = [{ question: 'Who is @owner?', answer: 'Ask @owner' }];
  assert.deepEqual((await save('faq', { answers })).answers, answers);
  assert.deepEqual(stored('faq').answers, [{ question: 'Who is @owner?', answer: `Ask <@${OWNER}>` }]);
  const { values } = await (await call('/dashboard/settings', { cookie: await pass(OWNER) })).json();
  assert.deepEqual([values.welcome.message, values.faq.answers], ['Hi {user}, see #general', answers]);
  await save('applications', { closed: 'Closed, says @owner' });
  assert.equal(stored('applications').closed, 'Closed, says @owner'); // The website shows this one.
});
