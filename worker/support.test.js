// The website support chat. Discord, the database and the AI are stand-ins.
import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import worker from './index.js';
import { ready } from './schema.ts';
import { writeStored } from './settings.ts';
import { database } from './stand-in.js';

const site = 'https://site.test';
const id = (n) => String(1564206080894967000n + BigInt(n));
const [G, BOT, STAFF, HELP] = [id(1), id(2), id(9), id(20)];
const WHO = { owner: id(3), ann: id(5), helper: id(6), outsider: id(8) };
let env, answers, posts, waits, members, down;

beforeEach(async () => {
  const limit = { limit: async () => ({ success: true }) };
  env = {
    ...database(), SIGNIN_LIMIT: limit, SUBMIT_LIMIT: limit, SAVE_LIMIT: limit, SIGNING_SECRET: 'test', DISCORD_BOT_TOKEN: 'bot',
    GUILD_ID: G, CHANNEL_ID: STAFF, DISCORD_CLIENT_ID: BOT, ORIGIN: site, ASSETS: { fetch: async () => new Response('404') },
    AI: { run: async (_model, { messages }) => ({ choices: [{ message: { content: answers.shift() ?? 'STAFF' }, finish_reason: 'stop' }], messages }) },
  };
  answers = []; posts = []; waits = []; down = false;
  members = { [WHO.owner]: [], [WHO.ann]: [], [WHO.helper]: [HELP] };
  mock.method(globalThis, 'fetch', async (input, init = {}) => {
    const url = new URL(input), path = url.pathname.replace('/api/v10', ''), method = init.method ?? 'GET';
    if (path === '/oauth2/token') return Response.json({ access_token: init.body.get('code') });
    if (path === '/users/@me') return Response.json({ id: WHO[init.headers.authorization.replace('Bearer ', '')], username: init.headers.authorization.replace('Bearer ', '') });
    if (method === 'GET') {
      if (path === `/guilds/${G}/channels`) return Response.json([]);
      if (path === `/guilds/${G}`) return Response.json({ id: G, name: 'Server', owner_id: WHO.owner, features: [], roles: [
        { id: G, name: '@everyone', permissions: '0', position: 0 }, { id: HELP, name: 'Helper', permissions: '0', position: 1 },
      ] });
      const [, user] = path.match(/\/members\/(\d+)$/) ?? [];
      if (user) return members[user] ? Response.json({ user: { id: user, username: Object.keys(WHO).find((n) => WHO[n] === user) }, roles: members[user] }) : Response.json({}, { status: 404 });
      if (path.startsWith('/users/')) return Response.json({ id: path.slice(7), username: Object.keys(WHO).find((n) => WHO[n] === path.slice(7)) ?? 'gone' });
    }
    if (method === 'POST' && path === `/channels/${STAFF}/messages`) {
      const body = JSON.parse(init.body);
      // Discord refuses cards without their flag, next to plain content, or with an empty text
      if (down || !(body.flags & (1 << 15)) || 'content' in body || JSON.stringify(body).includes('"content":""')) return Response.json({ code: 50035 }, { status: 400 });
      posts.push(body);
    }
    return Response.json({ id: id(99) });
  });
  await ready(env);
  await writeStored(env, 'access', { support: [HELP] }, { id: WHO.owner });
});

const call = (path, { cookie = '', ...init } = {}) => worker.fetch(new Request(site + path, { ...init, headers: { cookie, ...init.headers } }), env, { waitUntil: (work) => waits.push(work) });
const value = (response, name) => response.headers.getSetCookie().map((c) => c.split(';')[0]).find((c) => c.startsWith(`${name}=`));
async function pass(who, to = '/support') {
  const login = await call(`/login?to=${encodeURIComponent(to)}`);
  return value(await call(`/callback?code=${who}&state=${new URL(login.headers.get('location')).searchParams.get('state')}`, { cookie: value(login, '__Host-apply') }), '__Host-me');
}
const send = async (cookie, body, path = '/support/chat') => {
  const text = JSON.stringify(body);
  const response = await call(path, { method: 'POST', cookie, body: text, headers: { origin: site, 'content-length': String(text.length) } });
  return { status: response.status, ...(await response.json()) };
};
const read = async (cookie, path = '/support/chat') => {
  const response = await call(path, { cookie });
  return { status: response.status, ...(await response.json()) };
};
const finish = async () => { mock.timers?.reset?.(); await Promise.all(waits.splice(0)); };

test('the AI answers a support chat, and staff join when it cannot help', async (t) => {
  t.mock.method(globalThis, 'setTimeout', (work, ms) => { if (ms === 2000) queueMicrotask(work); else setTimeout(work, ms); });
  const cookie = await pass('outsider');
  answers = ['Open the plugin from the Creator Store.'];
  assert.equal((await send(cookie, { text: 'How do I open Team Chat?' })).ok, true);
  await finish();
  const seen = await read(cookie);
  assert.deepEqual(seen.lines.map((line) => [line.kind, line.text]), [['user', 'How do I open Team Chat?'], ['ai', 'Open the plugin from the Creator Store.']]);
  assert.equal(seen.person, false);
  assert.equal(posts.length, 0);

  answers = ['STAFF'];
  assert.equal((await send(cookie, { text: 'It still will not open.' })).ok, true);
  await finish();
  const asked = await read(cookie);
  assert.equal(asked.person, true);
  assert.match(asked.lines.at(-1).text, /joins you here soon/);
  assert.equal(posts.length, 1);
  assert.match(JSON.stringify(posts[0]), /support-claim:1/);
  assert.deepEqual(posts[0].allowed_mentions.roles, [HELP]);

  const helper = await pass('helper', 'dashboard');
  assert.equal((await read(await pass('ann', 'dashboard'), '/dashboard/support')).status, 403);
  const list = await read(helper, '/dashboard/support');
  assert.deepEqual(list.chats.map((chat) => [chat.name, chat.waiting]), [['outsider', true]]);
  assert.equal((await send(helper, { do: 'take', id: 1 }, '/dashboard/support')).ok, true);
  assert.equal((await send(helper, { id: 1, text: 'Which version of Studio?' }, '/dashboard/support')).ok, true);
  const after = await read(cookie);
  assert.equal(after.staff, 'helper');
  assert.equal(after.lines.at(-1).text, 'Which version of Studio?');
  assert.equal((await send(cookie, { do: 'close' })).ok, true);
  assert.equal((await read(cookie)).closed, true);
});

test('asking for a person calls staff without waiting for the AI', async (t) => {
  t.mock.method(globalThis, 'setTimeout', (work, ms) => { if (ms === 2000) queueMicrotask(work); });
  const cookie = await pass('ann');
  answers = ['Hi'];
  await send(cookie, { text: 'Hello' });
  await finish();
  assert.equal((await send(cookie, { do: 'person' })).ok, true);
  assert.equal((await read(cookie)).person, true);
  assert.equal(posts.length, 1);
  answers = ['should not be used'];
  await send(cookie, { text: 'Anyone there?' });
  await finish();
  assert.equal((await read(cookie)).lines.some((line) => line.text === 'should not be used'), false);
});

test('starting a session closes the chat that was open, and the new one is empty', async (t) => {
  t.mock.method(globalThis, 'setTimeout', (work, ms) => { if (ms === 2000) queueMicrotask(work); });
  const cookie = await pass('ann');
  answers = ['Hi'];
  await send(cookie, { text: 'Hello' });
  await finish();
  assert.equal((await read(cookie)).lines.length, 2);
  const started = await send(cookie, { do: 'start' });
  assert.equal(started.lines.length, 0);
  assert.equal(started.open, true);
  assert.equal(started.chat, null);
  assert.deepEqual((await read(await pass('owner', 'dashboard'), '/dashboard/support')).chats, []);
  answers = ['Sure'];
  await send(cookie, { text: 'Something else' });
  await finish();
  const again = await read(cookie);
  assert.deepEqual([again.chat, again.lines.map((line) => line.text)], [2, ['Something else', 'Sure']]);
  const closed = env.db.prepare("SELECT status FROM support_chats WHERE id = 1").get();
  assert.equal(closed.status, 'closed');
  const note = env.db.prepare("SELECT text FROM support_lines WHERE chat_id = 1 AND kind = 'note'").get();
  assert.match(note.text, /refreshed/);
});

test('the alert works without a role, and a chat still waits on the dashboard when Discord refuses it', async (t) => {
  t.mock.method(globalThis, 'setTimeout', (work, ms) => { if (ms === 2000) queueMicrotask(work); });
  t.mock.method(console, 'error', () => {});
  await writeStored(env, 'access', { support: [] }, { id: WHO.owner });
  const ann = await pass('ann'), outsider = await pass('outsider');
  await send(ann, { text: 'Hello' });
  await finish();
  assert.equal(posts.length, 1);
  down = true;
  answers = ['Hi'];
  await send(outsider, { text: 'Hello' });
  await finish();
  assert.equal((await send(outsider, { do: 'person' })).ok, true);
  assert.equal((await read(outsider)).person, true);
  const { chats } = await read(await pass('owner', 'dashboard'), '/dashboard/support');
  assert.deepEqual(chats.map((chat) => [chat.name, chat.waiting]), [['outsider', true], ['ann', true]]);
});
