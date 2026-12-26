// Posting as the bot from the dashboard: who can, where, and what ends up in Discord. Discord and the database are stand-ins.
import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import worker from './index.js';
import { ready } from './schema.ts';
import { writeStored } from './settings.ts';
import { database } from './stand-in.js';

const site = 'https://site.test';
const id = (n) => String(1564206080894967000n + BigInt(n));
const [G, WRITERS, NEWS, OWNER, WRITER, ANN] = [1, 2, 3, 4, 5, 6].map(id);
const [GENERAL, ANNOUNCEMENTS, SECRET, VOICE] = [21, 22, 23, 24].map(id);
const VIEW = String(1 << 10);
const people = { [OWNER]: ['owner', []], [WRITER]: ['writer', [WRITERS]], [ANN]: ['ann', []] };
const channels = [
  { id: GENERAL, name: 'general', type: 0 }, { id: ANNOUNCEMENTS, name: 'news', type: 5 },
  { id: SECRET, name: 'secret', type: 0, permission_overwrites: [{ id: G, allow: '0', deny: VIEW }] }, { id: VOICE, name: 'Voice', type: 2 },
].map((c, position) => ({ ...c, position }));
const member = (user) => ({ user: { id: user, username: people[user][0] }, roles: people[user][1], joined_at: new Date().toISOString() });
let env, posts, refuse;

beforeEach(async () => {
  const limit = { limit: async () => ({ success: true }) };
  env = { ...database(), SIGNIN_LIMIT: limit, SUBMIT_LIMIT: limit, SAVE_LIMIT: limit, SIGNING_SECRET: 'test', DISCORD_BOT_TOKEN: 'bot', GUILD_ID: G, CHANNEL_ID: SECRET, DISCORD_CLIENT_ID: id(9), ORIGIN: site };
  posts = []; refuse = false;
  mock.method(globalThis, 'fetch', async (input, init = {}) => {
    const path = new URL(input).pathname.replace('/api/v10', '');
    if (path === '/oauth2/token') return Response.json({ access_token: init.body.get('code') });
    if (path === '/users/@me') return Response.json({ id: init.headers.authorization.replace('Bearer ', '') });
    if (init.method === 'POST') {
      if (refuse) return Response.json({ code: 50013 }, { status: 403 });
      const form = init.body instanceof FormData && init.body;
      posts.push({ path, body: JSON.parse(form ? form.get('payload_json') : init.body), file: form && form.get('files[0]') });
      return Response.json({ id: id(99) });
    }
    if (path === `/guilds/${G}/members`) return Response.json(Object.keys(people).map(member));
    if (path === `/guilds/${G}/channels`) return Response.json(channels);
    if (path === `/guilds/${G}`) return Response.json({ id: G, owner_id: OWNER, features: [], roles: [{ id: G, name: '@everyone', permissions: VIEW, position: 0 }, { id: WRITERS, name: 'Writers', permissions: '0', position: 1 }, { id: NEWS, name: 'News', permissions: '0', position: 2 }] });
    const user = path.split('/').at(-1);
    return people[user] ? Response.json(member(user)) : Response.json([]);
  });
  await ready(env);
  await writeStored(env, 'access', { messages: [WRITERS] }, { id: OWNER });
  await writeStored(env, 'announcements', { on: true, role: NEWS }, { id: OWNER });
});

const call = (path, { cookie = '', ...init } = {}) => worker.fetch(new Request(site + path, { ...init, headers: { cookie, ...init.headers } }), env, { waitUntil: (work) => work });
const value = (response, name) => response.headers.getSetCookie().map((c) => c.split(';')[0]).find((c) => c.startsWith(`${name}=`));
async function pass(user) {
  const login = await call('/login?to=dashboard');
  return value(await call(`/callback?code=${user}&state=${new URL(login.headers.get('location')).searchParams.get('state')}`, { cookie: value(login, '__Host-apply') }), '__Host-me');
}
async function send(user, fields, headers = {}) {
  const body = new FormData();
  for (const [name, v] of Object.entries(fields)) body.set(name, v);
  const response = await call('/dashboard/messages', { method: 'POST', body, cookie: user && await pass(user), headers: { origin: site, 'content-length': '1000', ...headers } });
  return { status: response.status, ...(await response.json()) };
}
const hello = { kind: 'message', channel: GENERAL, text: 'Hello' };
const news = { kind: 'announcement', channel: ANNOUNCEMENTS, title: 'Big news', text: 'It is here' };
const picture = (type = 'image/png', size = 4) => new File([new Uint8Array(size)], 'a.png', { type });

test('only people who may use this part can look and post', async () => {
  const look = async (user) => (await call('/dashboard/messages', { cookie: user && await pass(user) })).status;
  assert.deepEqual([await look(''), await look(ANN), await look(WRITER), await look(OWNER)], [401, 403, 200, 200]);
  assert.equal((await send('', hello)).status, 401);
  assert.equal((await send(ANN, hello)).status, 403);
  assert.equal((await send(WRITER, hello, { origin: 'https://evil.test' })).status, 403);
  assert.equal((await send(WRITER, hello, { 'content-length': '11000000' })).status, 413);
  assert.equal(posts.length, 0);
});

test('people post only in text channels that they see', async () => {
  const seen = async (user) => (await (await call('/dashboard/messages', { cookie: await pass(user) })).json());
  assert.deepEqual(await seen(WRITER), { channels: [{ id: GENERAL, name: 'general' }, { id: ANNOUNCEMENTS, name: 'news' }], announce: true, role: 'News' });
  assert.equal((await seen(OWNER)).channels.length, 3);
  for (const channel of [SECRET, VOICE, id(77), '', '../x']) assert.equal((await send(WRITER, { ...hello, channel })).error, 'Choose a channel first.', channel);
  assert.equal(posts.length, 0);
  assert.equal((await send(OWNER, { ...hello, channel: SECRET })).status, 200);
});

test('a plain message has real mentions, notifies nobody and is in the log', async () => {
  const done = await send(WRITER, { ...hello, text: ' Hi @ann and @everyone,\r\nsee #news ' });
  assert.deepEqual(done, { status: 200, url: `https://discord.com/channels/${G}/${GENERAL}/${id(99)}` });
  assert.deepEqual(posts, [{ path: `/channels/${GENERAL}/messages`, body: { content: `Hi <@${ANN}> and @everyone,\nsee <#${ANNOUNCEMENTS}>`, allowed_mentions: { parse: [] } }, file: false }]);
  const row = env.db.prepare('SELECT name, area, fields FROM dashboard_log').get();
  assert.deepEqual({ ...row }, { name: 'writer', area: 'messages', fields: '["Posted a message in #general"]' });
});

test('an announcement is a card, and notifies its role only when asked', async () => {
  await send(WRITER, { ...news, link: 'https://a.test' });
  assert.deepEqual(posts[0].body.allowed_mentions, { parse: [] });
  assert.match(JSON.stringify(posts[0].body), /Big news\\nIt is here.*"url":"https:\/\/a\.test"/);
  await send(WRITER, { ...news, ping: 'yes', picture: picture() });
  assert.deepEqual(posts[1].body.allowed_mentions, { parse: [], roles: [NEWS] });
  assert.match(JSON.stringify(posts[1].body), /attachment:\/\/picture\.png/);
  assert.equal(posts[1].file.size, 4);
  await send(WRITER, { ...news, title: ' ' });
  assert.deepEqual(posts[2].body.components[0].components, [{ type: 10, content: 'It is here' }]);
  assert.equal(env.db.prepare('SELECT COUNT(*) AS n FROM news').get().n, 0);
});

test('an announcement goes on the news page only when asked, with the words as written', async () => {
  await send(WRITER, { ...news, text: 'Hi @ann', news: 'yes', link: 'https://a.test' });
  await send(WRITER, { ...hello, news: 'yes' });
  const shown = env.db.prepare('SELECT title, text, link, url FROM news').all().map((r) => ({ ...r }));
  assert.equal(shown.length, 1);
  assert.deepEqual({ ...shown[0], url: undefined }, { title: 'Big news', text: 'Hi @ann', link: 'https://a.test', url: undefined });
  assert.match(shown[0].url, /^https:\/\/discord\.com\/channels\//);
});

test('what can’t be posted is refused with a reason', async () => {
  const why = async (fields) => (await send(WRITER, fields)).error;
  assert.match(await why({ ...hello, text: ' ' }), /Write a text/);
  assert.match(await why({ ...news, text: '' }), /Write a text/);
  assert.match(await why({ ...hello, kind: 'other' }), /what to post/);
  assert.match(await why({ ...hello, text: 'x'.repeat(2001) }), /too much/);
  assert.match(await why({ ...news, link: 'javascript:alert(1)' }), /https/);
  assert.match(await why({ ...hello, picture: picture('image/svg+xml') }), /PNG/);
  assert.match(await why({ ...hello, picture: picture('image/png', 10e6 + 1) }), /10 MB/);
  await writeStored(env, 'announcements', { on: false }, { id: OWNER });
  assert.match(await why(news), /switched off/);
  assert.equal(posts.length, 0);
  assert.equal((await send(WRITER, { ...hello, text: '', picture: picture() })).status, 200);
  refuse = true;
  mock.method(console, 'error', () => {});
  assert.match(await why(hello), /Check my permissions/);
});
