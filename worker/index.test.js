// The rules that protect applicants. Discord, the database and the rate limits are stand-ins, so nothing leaves this computer.
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { beforeEach, mock, test } from 'node:test';
import { questions, readAnswers, roleQuestions } from '../src/lib/application.ts';
import worker from './index.js';
import { readSettings, writeStored } from './settings.ts';
import { database } from './stand-in.js';

const site = 'https://site.test';
const { privateKey, publicKey } = generateKeyPairSync('ed25519');
const users = { ann: { id: '1', username: 'ann' }, bob: { id: '2', username: 'bob' }, outsider: { id: '3', username: 'outsider' } };
const filled = (role, extra = {}) => ({
  role, age: 'Yes', zone: 'Other', hours: '4-7', unpaid: 'yes', rules: 'yes', terms: 'yes', check: 'person',
  ...Object.fromEntries(roleQuestions(role).filter((q) => !q.optional).map((q) => [q.id, q.options?.[0] ?? 'To help'])),
  ...extra,
});
const answers = filled(questions.role[0].options[0]);
let env, posts, silent;

beforeEach(() => {
  const { PRESENCE, db, DB } = database();
  const limit = (max) => { const seen = {}; return { limit: async ({ key }) => ({ success: (seen[key] = (seen[key] ?? 0) + 1) <= max }) }; };
  env = {
    db, DB, PRESENCE, SIGNIN_LIMIT: limit(20), SUBMIT_LIMIT: limit(5), SIGNING_SECRET: 'test', TURNSTILE_SECRET: 'turnstile', DISCORD_BOT_TOKEN: 'bot', GUILD_ID: 'g', CHANNEL_ID: 'c', DISCORD_CLIENT_ID: 'app',
    DISCORD_PUBLIC_KEY: publicKey.export({ type: 'spki', format: 'der' }).subarray(-32).toString('hex'),
    ASSETS: { fetch: async () => new Response('404 page', { headers: { 'content-security-policy': 'page' } }) },
  };
  posts = []; silent = 'nothing';
  mock.method(globalThis, 'fetch', async (input, init = {}) => {
    const path = new URL(input).pathname.replace('/api/v10', '');
    if (path === '/turnstile/v0/siteverify') {
      assert.equal(init.body.get('secret'), 'turnstile');
      return Response.json({ success: init.body.get('response') === 'person' });
    }
    if (path === '/oauth2/token') return Response.json({ access_token: init.body.get('code') });
    if (path === '/users/@me') return Response.json(users[init.headers.authorization.split(' ')[1]]);
    const member = Object.values(users).find(({ id }) => path === `/guilds/g/members/${id}`);
    if (member) return member === users.outsider ? Response.json({}, { status: 404 }) : Response.json({ user: member });
    if (path === '/gateway') return Response.json({ url: 'wss://gateway.discord.gg' });
    if (path.endsWith('/contributors')) {
      if (path.includes(silent)) return new Response('', { status: 403 });
      const repo = path.split('/').at(-2);
      return Response.json(repo === 'website' ? [{ login: 'ann', html_url: 'https://github.com/ann', avatar_url: 'https://avatars.githubusercontent.com/u/1', contributions: 2, type: 'User' }, { login: 'bot', html_url: 'https://github.com/bot', avatar_url: 'https://avatars.githubusercontent.com/u/2', contributions: 9, type: 'Bot' }, { login: 'cursoragent', html_url: 'https://github.com/cursoragent', avatar_url: '', contributions: 1, type: 'User' }] : [{ login: 'ann', html_url: 'https://github.com/ann', avatar_url: 'https://avatars.githubusercontent.com/u/1', contributions: 3, type: 'User' }]);
    }
    const form = init.body instanceof FormData;
    posts.push({ path, body: JSON.parse(form ? init.body.get('payload_json') : init.body), files: form ? [...init.body.entries()].filter(([name]) => name.startsWith('files[')).map(([, file]) => file) : [] });
    return Response.json({ id: 'message' });
  });
});

const ctx = { waitUntil: (work) => work };
const call = (path, { cookie = '', ...init } = {}) => worker.fetch(new Request(site + path, { ...init, headers: { cookie, ...init.headers } }), env, ctx);
const cookies = (response) => response.headers.getSetCookie();
const value = (response, name) => cookies(response).map((c) => c.split(';')[0]).find((c) => c.startsWith(`${name}=`));

async function signIn(code) {
  const login = await call('/login');
  const target = new URL(login.headers.get('location'));
  return { target, response: await call(`/callback?code=${code}&state=${target.searchParams.get('state')}`, { cookie: value(login, '__Host-apply') }) };
}
const pass = async (code) => value((await signIn(code)).response, '__Host-me');
const submit = (cookie, body = answers, headers = {}) => {
  const text = JSON.stringify(body);
  return call('/submit', { method: 'POST', cookie, body: text, headers: { origin: site, 'content-length': String(text.length), ...headers } });
};
const me = async (cookie) => (await call('/staff/me', { cookie })).json();

test('signing in asks only for the account, opens the form and uses safe cookies', async () => {
  const { target, response } = await signIn('ann');
  assert.equal(target.searchParams.get('scope'), 'identify');
  assert.equal(target.searchParams.get('code_challenge_method'), 'S256');
  assert.equal(response.headers.get('location'), '/staff/form');
  for (const c of cookies(response)) assert.match(c, /^__Host-.*Path=\/; .*HttpOnly; Secure; SameSite=Lax$/);
  assert.equal(value(response, '__Host-apply'), '__Host-apply=');
});

test('signing in or out from the menu goes back to that page, and never to another website', async () => {
  const from = async (to, code = 'ann') => {
    const login = await call(`/login?to=${encodeURIComponent(to)}`);
    return call(`/callback?code=${code}&state=${new URL(login.headers.get('location')).searchParams.get('state')}`, { cookie: value(login, '__Host-apply') });
  };
  const response = await from('/projects/team-chat');
  assert.equal(response.headers.get('location'), '/projects/team-chat');
  assert.equal((await me(value(response, '__Host-me'))).name, 'ann');
  assert.equal((await from('/staff')).headers.get('location'), '/staff');
  assert.equal((await from('/about', 'outsider')).headers.get('location'), '/staff?problem=join');
  for (const bad of ['https://evil.test', '//evil.test', '/\\evil.test', '/\t/evil.test', '/about; Domain=evil.test', 'about']) {
    assert.equal((await from(bad)).headers.get('location'), '/staff/form');
    assert.equal((await call(`/logout?to=${encodeURIComponent(bad)}`)).headers.get('location'), '/staff');
  }
  assert.equal((await call('/logout?to=/about')).headers.get('location'), '/about');
});

test('a sign-in with another state is refused', async () => {
  const login = await call('/login');
  for (const query of ['?code=ann&state=wrong', '?code=ann', '?error=access_denied']) {
    const response = await call(`/callback${query}`, { cookie: value(login, '__Host-apply') });
    assert.equal(response.headers.get('location'), '/staff?problem=cancelled');
    assert.equal(value(response, '__Host-me'), undefined);
  }
  assert.equal((await call('/callback?code=ann&state=undefined')).headers.get('location'), '/staff?problem=cancelled');
});

test('someone outside the server is not signed in', async () => {
  const { response } = await signIn('outsider');
  assert.equal(response.headers.get('location'), '/staff?problem=join');
  assert.equal(value(response, '__Host-me'), undefined);
});

test('someone outside the server can sign in for support', async () => {
  const login = await call('/login?to=/support');
  const response = await call(`/callback?code=outsider&state=${new URL(login.headers.get('location')).searchParams.get('state')}`, { cookie: value(login, '__Host-apply') });
  assert.equal(response.headers.get('location'), '/support');
  assert.equal((await me(value(response, '__Host-me'))).name, 'outsider');
});

test('signing in for the support chat opens the chat, and a problem shows on the support page', async () => {
  const login = await call('/login?to=/support%23chat');
  const state = new URL(login.headers.get('location')).searchParams.get('state');
  const back = (query) => call(`/callback?${query}&state=${state}`, { cookie: value(login, '__Host-apply') });
  assert.equal((await back('code=outsider')).headers.get('location'), '/support#chat');
  assert.equal((await back('error=access_denied')).headers.get('location'), '/support?problem=cancelled');
  assert.equal((await call('/login?to=/support%23other')).headers.getSetCookie()[0].includes('/support'), false);
});

test('a changed or old pass does not work', async () => {
  const cookie = await pass('ann');
  assert.equal((await me(cookie)).name, 'ann');
  const [body, signature] = cookie.replace('__Host-me=', '').split('.');
  const forged = btoa(atob(body).replace('"1"', '"2"')).replace(/=+$/, '');
  assert.equal((await me(`__Host-me=${forged}.${signature}`)).name, null);
  mock.timers.enable({ apis: ['Date'], now: Date.now() + 31 * 86400e3 });
  assert.equal((await me(cookie)).name, null);
  mock.timers.reset();
});

test('an application reaches the staff channel once, and only its owner sees the status', async () => {
  const [ann, bob] = [await pass('ann'), await pass('bob')];
  assert.equal((await submit(ann)).status, 200);
  assert.equal((await submit(ann)).status, 409);
  const sent = posts.filter(({ path }) => path === '/channels/c/messages');
  assert.equal(sent.length, 1);
  assert.equal(sent[0].body.embeds[0].title, 'ann');
  assert.deepEqual(await me(ann), { name: 'ann', application: { decision: null, role: null } });
  assert.deepEqual(await me(bob), { name: 'bob', application: null });
  // The database holds the status, not the answers.
  assert.doesNotMatch(JSON.stringify(env.db.prepare('SELECT * FROM applications').all()), /To help|4-7/);
});

test('each role is checked against its own questions', () => {
  const content = filled('Content Manager');
  assert.equal(readAnswers({ ...answers, argument: undefined }), null);
  assert.equal(readAnswers({ ...answers, role: 'Content Manager' }), null);
  const got = readAnswers(content);
  assert.equal(got.role, 'Content Manager');
  assert.ok(got.fields.some((f) => f.name === 'What they can make'));
  assert.ok(!got.fields.some((f) => f.name.startsWith('Two members')));
  assert.notDeepEqual(roleQuestions('Moderator').map((q) => q.id), roleQuestions('Event Host').map((q) => q.id));
});

test('an application is refused without a sign-in, from another site, incomplete, too large or too often', async () => {
  const cookie = await pass('ann');
  assert.equal((await submit('')).status, 401);
  assert.equal((await submit(cookie, answers, { origin: 'https://evil.test' })).status, 403);
  assert.equal((await submit(cookie, { ...answers, age: 'No' })).status, 400);
  assert.equal((await submit(cookie, { ...answers, unpaid: undefined })).status, 400);
  assert.equal((await submit(cookie, { ...answers, why: 'x'.repeat(1001) })).status, 400);
  assert.equal((await submit(cookie, { ...answers, junk: 'x'.repeat(40000) })).status, 413);
  await submit(cookie, { check: 'person' });
  assert.equal((await submit(cookie)).status, 429);
  assert.equal(posts.length, 0);
});

// As the form page sends it.
const submitFiles = async (cookie, files, length) => {
  const form = new FormData();
  form.append('answers', JSON.stringify(answers));
  for (const file of files) form.append('files', file);
  const { headers, body } = new Response(form);
  const bytes = await new Response(body).arrayBuffer();
  return call('/submit', { method: 'POST', cookie, body: bytes, headers: { origin: site, 'content-type': headers.get('content-type'), 'content-length': String(length ?? bytes.byteLength) } });
};
const file = (name, content = '%PDF-1.7') => new File([content], name);
const word = 'PK\x03\x04 [Content_Types].xml word/document.xml';

test('files go to the staff channel with the application, and nowhere else', async () => {
  const cookie = await pass('ann');
  const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal((await submitFiles(cookie, [file('my \u202Efdp/CV.PDF'), file('letter.docx', word), file('a.jpeg', jpg)])).status, 200);
  const sent = posts.filter(({ path }) => path === '/channels/c/messages');
  assert.equal(sent.length, 1);
  assert.equal(sent[0].body.embeds[0].title, 'ann');
  assert.deepEqual(sent[0].files.map((f) => [f.name, f.type]), [['my _fdp_CV.pdf', 'application/pdf'], ['letter.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'], ['a.jpeg', 'image/jpeg']]);
  assert.equal(await sent[0].files[1].text(), word);
  assert.deepEqual(sent[0].body.attachments.map((a) => a.filename), sent[0].files.map((f) => f.name));
  assert.doesNotMatch(JSON.stringify(env.db.prepare('SELECT * FROM applications').all()), /CV|letter/);
  // Files are optional
  assert.equal((await submitFiles(await pass('bob'), [])).status, 200);
  assert.equal((await submitFiles(await pass('bob'), [file('a.png', png)])).status, 409);
});

test('files of another kind, too many or too big are refused', async () => {
  env.SUBMIT_LIMIT = { limit: async () => ({ success: true }) };
  const cookie = await pass('ann');
  const bad = [
    [file('cv.exe')], [file('cv.pdf.html')], [file('cv')], [file('cv.pdf', 'MZ')], [file('cv.pdf', '')], [file('cv.png')], [file('cv.docx', 'PK\x03\x04 other')], [file('cv.docx', `${word} word/vbaProject.bin`)],
    [file('ok.pdf'), file('bad.pdf', '<html>')], Array.from({ length: 4 }, () => file('cv.pdf')), [file('cv.constructor')],
  ];
  for (const files of bad) assert.deepEqual(await (await submitFiles(cookie, files)).json(), { error: 'files' }, files[0].name);
  // A little over 10 MB still fits in the request, a lot over is refused before it is read
  assert.equal((await submitFiles(cookie, [file('cv.pdf', `%PDF-${'x'.repeat(10e6)}`)])).status, 400);
  assert.equal((await submitFiles(cookie, [file('cv.pdf')], 11e6)).status, 413);
  assert.equal((await submit(cookie, { ...answers, files: ['cv.pdf'] })).status, 400);
  assert.equal(posts.length, 0);
  assert.equal((await me(cookie)).application, null);
});

test('an application is refused when the check against bots is missing or not passed', async () => {
  const cookie = await pass('ann');
  for (const check of [undefined, '', 1, 'bot', 'x'.repeat(2049)]) {
    const response = await submit(cookie, { ...answers, check });
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { error: 'check' });
  }
  assert.equal(posts.length, 0);
});

test('a closed form or role takes no applications', async () => {
  const cookie = await pass('ann');
  const { applications } = await readSettings(env);
  await writeStored(env, 'applications', { ...applications, roles: applications.roles.filter((r) => r !== answers.role) }, users.ann);
  assert.equal((await (await submit(cookie)).json()).error, 'closed');
  await writeStored(env, 'applications', { ...applications, on: false }, users.ann);
  assert.equal((await submit(cookie)).status, 403);
  assert.equal(posts.length, 0);
});

test('signing in is limited per address', async () => {
  for (let i = 0; i < 20; i++) await call('/login');
  assert.equal((await call('/login')).headers.get('location'), '/staff?problem=busy');
});

test('Discord requests need a valid and recent signature', async () => {
  const send = (at, body = '{"type":1}', signed = body) => call('/interactions', { method: 'POST', body, headers: {
    'x-signature-timestamp': at, 'x-signature-ed25519': sign(null, Buffer.from(at + signed), privateKey).toString('hex') } });
  const now = String(Math.floor(Date.now() / 1000));
  assert.deepEqual(await (await send(now)).json(), { type: 1 });
  assert.equal((await send(now, '{"type":1}', '{"type":2}')).status, 401);
  assert.equal((await send(String(now - 600))).status, 401);
  assert.equal((await send('soon')).status, 401);
  assert.equal((await call('/interactions', { method: 'POST', body: '{}' })).status, 401);
});

test('deciding needs the right permissions in our own server', async () => {
  const decide = async (guild_id, permissions) => {
    const at = String(Math.floor(Date.now() / 1000));
    const body = JSON.stringify({ type: 3, guild_id, member: { permissions, user: { id: '9' } }, data: { custom_id: 'approve:x' } });
    return (await call('/interactions', { method: 'POST', body, headers: { 'x-signature-timestamp': at, 'x-signature-ed25519': sign(null, Buffer.from(at + body), privateKey).toString('hex') } })).json();
  };
  assert.equal((await decide('g', '0')).type, 4);
  assert.equal((await decide('g', String(0x20))).type, 4); // Manage Server alone can't give a role
  assert.equal((await decide('other', String(0x8))).type, 4);
  assert.equal((await decide('g', String(0x8))).type, 9);
});

test('every answer has the security headers, and another site cannot sign anyone out', async () => {
  for (const path of ['/staff/me', '/login', '/logout', '/nothing']) {
    const response = await call(path);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff', path);
    assert.match(response.headers.get('strict-transport-security'), /max-age=31536000/, path);
    assert.ok(response.headers.get('content-security-policy'), path);
  }
  assert.equal((await call('/nothing')).headers.get('content-security-policy'), 'page');
  assert.equal(cookies(await call('/logout', { headers: { 'sec-fetch-site': 'cross-site' } })).length, 0);
  assert.equal(value(await call('/logout', { headers: { 'sec-fetch-site': 'same-origin' } }), '__Host-me'), '__Host-me=');
});

test('the status page says whether the bot is online and the website works', async () => {
  env.PRESENCE = { idFromName: (name) => name, get: () => ({ fetch: async (to) => (new URL(to).pathname === '/status' ? Response.json({ online: true, since: 1, closed: null }) : new Response('OK')) }) };
  const up = await (await call('/status.json')).json();
  assert.equal(up.website, true);
  assert.equal(up.database, true);
  assert.equal(up.discord, true);
  assert.equal(up.applications.on, true);
  assert.equal(typeof up.took, 'number');
  assert.deepEqual(up.bot, { online: true, since: 1, closed: null });
  env.PRESENCE = { idFromName: (name) => name, get: () => ({ fetch: async () => { throw new Error('gone'); } }) };
  env.DB = { prepare: () => ({ first: async () => { throw new Error('gone'); } }) };
  mock.method(console, 'error', () => {});
  const down = await (await call('/status.json')).json();
  assert.equal(down.website, false);
  assert.equal(down.database, false);
  assert.deepEqual(down.bot, { online: false, since: null, closed: null });
});

test('the About page lists people who committed, and leaves bots out', async () => {
  let kept = 0;
  globalThis.caches = { default: { match: async () => undefined, put: async () => { kept++; } } };
  const people = await (await call('/contributors.json')).json();
  assert.deepEqual(people, [{ login: 'ann', url: 'https://github.com/ann', contributions: 3 * 6 + 2, projects: ['Team Chat', 'Keykeep Authenticator', 'Cogwright', 'Refract', 'Nova AI', 'GitHub Releases', 'Website'] }]);
  assert.equal(kept, 1);
  // GitHub says no for one of them: that list is not kept for a day
  silent = 'refract';
  const partial = await call('/contributors.json');
  assert.equal(partial.headers.get('cache-control'), 'public, max-age=300');
  assert.equal((await partial.json())[0].contributions, 3 * 5 + 2);
  assert.equal(kept, 1);
});

test('a person saves their own settings, and a wrong one is refused', async () => {
  env.SAVE_LIMIT = { limit: async () => ({ success: true }) };
  assert.deepEqual(await (await call('/settings/me')).json(), { name: null });
  const cookie = await pass('ann');
  const blank = { name: 'ann', display: '', pronouns: '', look: 'cream', motion: 'device', size: 'normal', space: 'normal', links: 'always', named: false, clock: '24', contrast: 'normal', width: 'normal', start: 'overview', confirm: true, listed: true, messages: false };
  assert.deepEqual(await (await call('/settings/me', { cookie })).json(), blank);
  const send = (body, headers = {}) => {
    const text = JSON.stringify(body);
    return call('/settings/me', { method: 'POST', cookie, body: text, headers: { origin: site, 'content-length': String(text.length), ...headers } });
  };
  const good = { display: 'Ann', pronouns: 'she/her', look: 'ink', motion: 'less', size: 'large', space: 'compact', links: 'hover', named: true, clock: '12', contrast: 'high', width: 'wide', start: 'messages', confirm: false, listed: false, messages: true };
  assert.deepEqual(await (await send(good)).json(), { ok: true });
  assert.deepEqual(await (await call('/settings/me', { cookie })).json(), { name: 'ann', ...good });
  assert.equal((await send({ ...good, display: 'x'.repeat(33) })).status, 400);
  assert.equal((await send({ ...good, look: 'blue' })).status, 400);
  assert.equal((await send(good, { origin: 'https://evil.test' })).status, 403);
  assert.equal((await call('/settings/me', { method: 'POST', body: '{}', headers: { origin: site, 'content-length': '2' } })).status, 401);
  assert.equal((await send({ ...good, size: 'huge' })).status, 400);
  assert.equal((await send({ ...good, clock: '13' })).status, 400);
  assert.equal((await send({ ...good, contrast: 'low' })).status, 400);
  assert.equal((await send({ ...good, start: 'chat' })).status, 400);
  assert.deepEqual(await (await send({ display: '', pronouns: '', look: 'cream', motion: 'device', size: 'normal', space: 'normal', links: 'always', named: false, clock: '24', listed: true, messages: false })).json(), { ok: true });
  assert.deepEqual(await (await call('/settings/me', { cookie })).json(), blank);
  assert.deepEqual(await (await call('/settings/me', { cookie: await pass('bob') })).json(), { ...blank, name: 'bob' });
});
