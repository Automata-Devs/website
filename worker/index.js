import { canApply, readAnswers, readPrevious, uploads } from '../src/lib/application.ts';
import { maxAppeal } from '../src/lib/appeals.ts';
import { places } from '../src/lib/dashboard.ts';
import { maxLeave, readLeave } from '../src/lib/leave.ts';
import { mine, send } from './bot/appeals.ts';
import { applicationPost, askedEdit, postApplication } from './bot/applications.ts';
import { edit as patchMessage } from './bot/kit.ts';
import { reviewApplication } from './bot/review.ts';
import { interactions, runJobs, tick } from './bot/index.ts';
import { mayAsk, myLeave, request as askLeave, whoIs, withdraw } from './bot/leave.ts';
import { admit, LINK_MINUTES } from './bot/members.ts';
import { dashboard, mayOpen, readSite } from './dashboard.js';
import { headers as security } from './headers.js';
import { tell, watch } from './live.ts';
import { linker, mentions, named, picture } from './mentions.ts';
import { b64, readPass, signPass } from './pass.ts';
import { preferences } from './preferences.ts';
import { ready } from './schema.ts';
import { readSettings } from './settings.ts';
import { countMembers, countVisit, team } from './team.ts';
import { support, staffSupport, maySupport } from './support.ts';
import { talk } from './talk.ts';
import { readFiles } from './uploads.ts';
import { news } from './news.ts';
import { updates } from './updates.ts';
import { contributors } from './contributors.ts';

export { Presence } from './bot/presence.ts';

const API = 'https://discord.com/api/v10';
// Where the staff application starts. The website itself is at /.
const START = '/staff';
const FORM = '/staff/form';
const DASHBOARD = '/dashboard';
const APPEALS = '/appeals';
// Used to be a page. Now it leads to that part of the dashboard, also after signing in there.
const LEAVE = '/leave';
const SUPPORT = '/support';
// The chat on that page, which has no address of its own.
const SUPPORT_CHAT = '/support#chat';
const COOKIE = '__Host-apply';
// How long someone stays signed in, in seconds. The privacy policy names it too.
const STAY = 30 * 86400;
const enc = new TextEncoder();

const random = () => b64(crypto.getRandomValues(new Uint8Array(32)));

// Remembers who signed in. Older passes with another kind went to staff inside applications, so those must not sign anyone in.
const signSession = (env, user) => signPass(env, 'session', user);

const ME = '__Host-me';
const cookie = (request, name) => (request.headers.get('cookie') ?? '').split('; ').find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1) ?? '';
const meCookie = (value, age = STAY) => `${ME}=${value}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;
const session = (request, env) => readPass(env, 'session', cookie(request, ME), STAY);
const redirect = (location, setCookie) => new Response(null, { status: 302, headers: { location, 'cache-control': 'no-store', ...(setCookie && { 'set-cookie': setCookie }) } });
// The page of this website to go back to after signing in or out. Anything else, such as another website, is ignored.
const goBack = (url) => {
  const to = url.searchParams.get('to') ?? '';
  if (to === 'dashboard') return DASHBOARD;
  if (to === SUPPORT_CHAT) return to;
  if (to === '/edit') return to;
  // The only address with a query: one chat, and nothing the sign-in can be pointed at besides this site.
  if (/^\/chat\?with=\d{17,20}$/.test(to)) return to;
  return /^\/(?!\/)[\w/-]*$/.test(to) ? to : null;
};
const toHome = (setCookie) => redirect(START, setCookie);
// The start page explains these. The words are in src/app/staff/staff-status.tsx.
const problem = (code, page = START) => redirect(`${page}?problem=${code}`);
const latest = (env, userId) => env.DB.prepare('SELECT decision, role FROM applications WHERE user_id = ? ORDER BY rowid DESC LIMIT 1').bind(userId).first();

// Tells the start page who is signed in and where their application stands.
async function status(request, env) {
  const me = await session(request, env);
  const row = me && (await latest(env, me.id));
  return json({ name: me?.name ?? null, application: row ?? null });
}

async function login(url, env) {
  const state = random();
  const verifier = random();
  const target = new URL('https://discord.com/oauth2/authorize');
  target.search = new URLSearchParams({
    response_type: 'code', client_id: env.DISCORD_CLIENT_ID, scope: 'identify',
    redirect_uri: `${url.origin}/callback`, state, code_challenge_method: 'S256',
    code_challenge: b64(await crypto.subtle.digest('SHA-256', enc.encode(verifier))),
  });
  return new Response(null, {
    status: 302,
    headers: { location: target.href, 'set-cookie': `${COOKIE}=${state}.${verifier}.${goBack(url) ?? 'form'}; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Lax`, 'cache-control': 'no-store' },
  });
}

// Only these pages can show what went wrong.
const pageOf = (to) => (to === LEAVE ? DASHBOARD : to === SUPPORT_CHAT ? SUPPORT : [DASHBOARD, APPEALS, SUPPORT].includes(to) ? to : START);

async function callback(url, request, env) {
  const [state, verifier, to] = cookie(request, COOKIE).split('.');
  const page = pageOf(to);
  const code = url.searchParams.get('code');
  if (!code || !verifier || state !== url.searchParams.get('state')) return problem('cancelled', page);

  const tokenResponse = await fetch(`${API}/oauth2/token`, {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'authorization_code', client_id: env.DISCORD_CLIENT_ID, code, redirect_uri: `${url.origin}/callback`, code_verifier: verifier }),
  });
  if (!tokenResponse.ok) {
    console.error('token exchange', tokenResponse.status);
    return problem('signin', page);
  }
  const who = await fetch(`${API}/users/@me`, { headers: { authorization: `Bearer ${(await tokenResponse.json()).access_token}` } });
  if (!who.ok) {
    console.error('user lookup', who.status);
    return problem('signin', page);
  }
  const account = await who.json();
  const member = await lookup(env, account.id);
  if (to === 'form') return enter(request, env, member);
  // Someone who was banned or kicked must be able to appeal. A support chat is for anyone who uses our projects. Everything else still checks that they are in the server.
  if (member.status === 404 && [APPEALS, SUPPORT, SUPPORT_CHAT].includes(to)) return redirect(to, meCookie(await signSession(env, account)));
  if (!member.ok) return problem(member.status === 404 ? 'join' : 'membership', page);
  // Everyone in the server can sign in. What they can open is checked in worker/dashboard.js.
  return redirect(to, meCookie(await signSession(env, (await member.json()).user)));
}

// Whether someone is in the server, asked by the bot.
const lookup = (env, userId) => fetch(`${API}/guilds/${env.GUILD_ID}/members/${userId}`, { headers: { authorization: `Bot ${env.DISCORD_BOT_TOKEN}` } });

// Remembered applicants skip the Discord sign-in: the bot checks that they're still in the server.
async function apply(request, env) {
  const me = await session(request, env);
  if (!me) return new Response(null, { status: 302, headers: { location: '/login' } });
  return enter(request, env, await lookup(env, me.id));
}

// Opens the form for a member, or the start page when they have an open application or a decision.
async function enter(request, env, member) {
  if (member.status === 404) return problem('join');
  if (!member.ok) {
    console.error('member lookup', member.status);
    return problem('membership');
  }
  const { user } = await member.json();
  const row = await latest(env, user.id);
  const remember = meCookie(await signSession(env, user));
  if (canApply(row) && !(await readSite(env)).applications.on) return redirect(`${START}?problem=closed`, remember);
  // Someone who was denied or removed sees that page once per device before they can apply again.
  if (row && (!canApply(row) || (await session(request, env))?.id !== user.id)) return toHome(remember);
  return redirect(FORM, remember);
}

const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
// Asks Cloudflare whether the check on the page was passed. Each token works once and for 5 minutes. No answer means no.
async function human(env, token) {
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST', body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token }), signal: AbortSignal.timeout(10000),
  });
  const { success, 'error-codes': codes } = await response.json();
  if (!success) console.error('bot check', codes);
  return success === true;
}

// What every form has in common: who sends it, that it is a person, how often and how much. Who it is comes from the session, never from the form.
async function read(request, env, { withFiles = false, check = true } = {}) {
  const { origin } = new URL(request.url);
  if (request.headers.get('origin') !== origin) return json({ error: 'failed' }, 403);
  const me = await session(request, env);
  if (!me) return json({ error: 'signin' }, 401);
  if (!(await env.SUBMIT_LIMIT.limit({ key: me.id })).success) return json({ error: 'busy' }, 429);
  // The longest possible application is about 5,000 characters, which always fits in 32 KB. An appeal is shorter.
  // Files come in a form, next to the same JSON.
  const form = withFiles && request.headers.get('content-type')?.startsWith('multipart/form-data');
  if (!(Number(request.headers.get('content-length') ?? NaN) <= 32768 + (form ? uploads.bytes : 0))) return json({ error: form ? 'files' : 'answers' }, 413);
  const sent = await (form ? request.formData().then((f) => ({ ...JSON.parse(f.get('answers')), files: f.getAll('files') })) : request.json()).catch(() => null);
  if (check && !(await human(env, Object(sent).check))) return json({ error: 'check' }, 403);
  return { me, sent };
}

// Takes an appeal from /appeals.
async function appeal(request, env) {
  const got = await read(request, env);
  if (got instanceof Response) return got;
  const sent = Object(got.sent);
  // Someone who isn't in the server has no list to mention from, so their text stays as it is
  const member = await lookup(env, got.me.id);
  if (member.ok && typeof sent.text === 'string') {
    const link = await linker(env, await member.json(), sent.text).catch((error) => { console.error('mentions', error); return (text) => text; });
    sent.text = link(sent.text.trim(), maxAppeal);
  }
  const error = await send(env, got.me.id, sent);
  return error ? json({ error }, error === 'answers' ? 400 : 409) : json({ ok: true });
}

// Takes a leave request from the dashboard, for which being staff is enough.
async function leave(request, env) {
  const got = await read(request, env);
  if (got instanceof Response) return got;
  const found = await lookup(env, got.me.id);
  if (!found.ok && found.status !== 404) throw new Error(`member lookup ${found.status}`);
  const member = found.ok && await found.json();
  if (!member || !mayAsk(await whoIs(env, member))) return json({ error: 'staff' }, 403);
  const settings = await readSettings(env);
  if (!settings.leave.on) return json({ error: 'closed' }, 403);
  const wanted = readLeave(got.sent);
  if (!wanted) return json({ error: 'answers' }, 400);
  const link = await linker(env, member, wanted.text).catch((error) => { console.error('mentions', error); return (text) => text; });
  return (await askLeave(env, settings, got.me.id, { ...wanted, text: link(wanted.text, maxLeave) })) ? json({ ok: true }) : json({ error: 'open' }, 409);
}

// Takes back an open leave request. Only their own, so it needs no check against bots.
async function takeBack(request, env) {
  const got = await read(request, env, { check: false });
  if (got instanceof Response) return got;
  await ready(env);
  const { id } = Object(got.sent);
  return Number.isSafeInteger(id) && (await withdraw(env, got.me.id, id)) ? json({ ok: true }) : json({ error: 'decided' }, 409);
}

// The last step for new members, from /verify: the bot check, and then the roles that open the server.
// The link from the bot says who it is, so nobody has to sign in.
async function verify(request, env) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return json({ error: 'failed' }, 403);
  if (!(Number(request.headers.get('content-length') ?? NaN) <= 8192)) return json({ error: 'failed' }, 413);
  const sent = Object(await request.json().catch(() => null));
  const who = await readPass(env, 'verify', String(sent.pass), LINK_MINUTES * 60);
  if (!who) return json({ error: 'link' }, 403);
  if (!(await env.SUBMIT_LIMIT.limit({ key: `verify:${who.id}` })).success) return json({ error: 'busy' }, 429);
  if (!(await human(env, sent.check))) return json({ error: 'check' }, 403);
  const member = await lookup(env, who.id);
  if (member.status === 404) return json({ error: 'join' }, 403);
  if (!member.ok) throw new Error(`member lookup ${member.status}`);
  const refused = await admit(env, await readSettings(env), await member.json());
  if (refused) console.error('verify', refused);
  return refused ? json({ error: 'role' }, 500) : json({ ok: true });
}

// Takes an application from the form page.
async function submit(request, env, ctx) {
  const got = await read(request, env, { withFiles: true });
  if (got instanceof Response) return got;
  const { me, sent } = got;
  const answers = readAnswers(sent);
  if (!answers) return json({ error: 'answers' }, 400);
  const files = await readFiles(sent.files);
  if (!files) return json({ error: 'files' }, 400);
  const { applications } = await readSettings(env);
  if (!applications.on || !applications.roles.includes(answers.role)) return json({ error: 'closed' }, 403);
  const member = await lookup(env, me.id);
  if (member.status === 404) return json({ error: 'join' }, 403);
  if (!member.ok) throw new Error(`member lookup ${member.status}`);
  const person = await member.json();
  const { user } = person;
  // An answer that would get too long for Discord keeps the names as text
  const link = await linker(env, person, answers.fields).catch((error) => { console.error('mentions', error); return (text) => text; });
  const fields = answers.fields.map(({ name, value }) => ({ name, value: link(value, 1024) }));

  // One statement, so sending twice at once can't add two applications.
  const id = crypto.randomUUID();
  const added = await env.DB.prepare("INSERT INTO applications (id, user_id) SELECT ?1, ?2 WHERE NOT EXISTS (SELECT 1 FROM applications WHERE user_id = ?2 AND (decision IS NULL OR decision NOT IN ('denied', 'fired')))").bind(id, user.id).run();
  if (!added.meta.changes) return json({ error: 'applied' }, 409);

  let thank;
  try {
    thank = await postApplication(env, applications.channel, id, user, answers.role, fields, files);
  } catch (error) {
    // The team never saw it, so they must be able to send it again
    await env.DB.prepare('DELETE FROM applications WHERE id = ?').bind(id).run();
    throw error;
  }
  ctx.waitUntil(thank().catch((error) => console.error(error)));
  ctx.waitUntil(reviewApplication(env, { id, user, role: answers.role, fields, files: files.length }).catch((error) => console.error('application review', error)));
  return json({ ok: true });
}

// What the status page needs to show the edit button, or the request form.
async function editState(request, env) {
  const me = await session(request, env);
  if (!me) return json({ error: 'signin' }, 401);
  await ready(env);
  const row = await env.DB.prepare('SELECT id, decision, edits, edit_allowed, edit_reason, edit_asked_at FROM applications WHERE user_id = ? ORDER BY rowid DESC LIMIT 1').bind(me.id).first();
  if (!row || row.decision) return json({ state: 'none' });
  const canEdit = row.edits === 0 || !!row.edit_allowed;
  if (!canEdit) return json({ state: row.edit_asked_at && row.edit_reason ? 'requested' : 'locked', edits: row.edits, reason: row.edit_reason ?? null });
  const post = await applicationPost(env, row.id).catch(() => null);
  const fields = post?.embeds?.[0]?.fields ?? [];
  const role = fields.find((f) => f.name === 'Role')?.value ?? '';
  const answers = post ? readPrevious(role, fields) : null;
  if (!answers) return json({ state: 'unavailable', edits: row.edits });
  return json({ state: 'available', name: me.name, edits: row.edits, allowed: !!row.edit_allowed, answers });
}

// Opens the form in edit mode when the application can be edited.
async function openEdit(request, env) {
  const me = await session(request, env);
  if (!me) return redirect('/login?to=/edit');
  await ready(env);
  const row = await env.DB.prepare('SELECT decision, edits, edit_allowed FROM applications WHERE user_id = ? ORDER BY rowid DESC LIMIT 1').bind(me.id).first();
  if (!row || row.decision) return redirect(START);
  return redirect(row.edits === 0 || row.edit_allowed ? `${FORM}?edit=1` : START);
}

// Takes the changed answers of an open application. The first edit is free; later ones need a reviewer's yes.
async function editApplication(request, env) {
  const got = await read(request, env, { withFiles: true });
  if (got instanceof Response) return got;
  const { me, sent } = got;
  const answers = readAnswers(sent);
  if (!answers) return json({ error: 'answers' }, 400);
  await ready(env);
  const row = await env.DB.prepare('SELECT id, decision, edits, edit_allowed FROM applications WHERE user_id = ? ORDER BY rowid DESC LIMIT 1').bind(me.id).first();
  if (!row || row.decision) return json({ error: 'none' }, 409);
  if (!(row.edits === 0 || row.edit_allowed)) return json({ error: 'locked' }, 403);
  const { applications } = await readSettings(env);
  if (!applications.on || !applications.roles.includes(answers.role)) return json({ error: 'closed' }, 403);
  const member = await lookup(env, me.id);
  if (member.status === 404) return json({ error: 'join' }, 403);
  if (!member.ok) throw new Error(`member lookup ${member.status}`);
  const person = await member.json();
  const link = await linker(env, person, answers.fields).catch((error) => { console.error('mentions', error); return (text) => text; });
  const fields = answers.fields.map(({ name, value }) => ({ name, value: link(value, 1024) }));
  const current = await applicationPost(env, row.id);
  if (!current) return json({ error: 'failed' }, 500);
  const embed = current.embeds[0] ?? {};
  await patchMessage(env, current.channel, current.id, { embeds: [{
    title: embed.title ?? person.user.username, description: embed.description ?? `User ID: ${person.user.id}`, color: embed.color ?? 0xfdf8ed, fields,
    footer: { text: `Edited by the applicant${row.edits > 0 ? '' : ' for the first time'}` },
  }] });
  await env.DB.prepare('UPDATE applications SET edits = edits + 1, edit_allowed = 0, edit_reason = NULL, edit_asked_at = NULL WHERE id = ?').bind(row.id).run();
  return json({ ok: true });
}

// A request for another edit, with a reason. Every application reviewer gets a DM with buttons to answer it.
async function requestEdit(request, env) {
  const got = await read(request, env, { check: false });
  if (got instanceof Response) return got;
  const sent = Object(got.sent);
  const reason = typeof sent.reason === 'string' ? sent.reason.trim().slice(0, 500) : '';
  if (!reason) return json({ error: 'reason' }, 400);
  await ready(env);
  const { me } = got;
  const row = await env.DB.prepare('SELECT id, decision, edits, edit_allowed, edit_asked_at FROM applications WHERE user_id = ? ORDER BY rowid DESC LIMIT 1').bind(me.id).first();
  if (!row || row.decision) return json({ error: 'none' }, 404);
  if (row.edits === 0 || row.edit_allowed) return json({ error: 'free' }, 409);
  if (row.edit_asked_at) return json({ error: 'asked' }, 409);
  const saved = await env.DB.prepare('UPDATE applications SET edit_reason = ?, edit_asked_at = ? WHERE id = ? AND decision IS NULL AND edit_asked_at IS NULL AND edits > 0 AND edit_allowed = 0').bind(reason, Date.now(), row.id).run();
  if (!saved.meta.changes) return json({ error: 'asked' }, 409);
  const post = await applicationPost(env, row.id).catch(() => null);
  const role = post?.embeds?.[0]?.fields?.find((f) => f.name === 'Role')?.value ?? 'a staff role';
  await askedEdit(env, { id: row.id, user: me.id, role, reason }).catch((error) => console.error('edit request', error));
  return json({ ok: true });
}

// Who and what a text field can mention. Only for members of the server, and only the channels they see in Discord too.
async function mentionable(request, env) {
  const me = await session(request, env);
  if (!me) return json({ error: 'signin' }, 401);
  if (!(await env.SAVE_LIMIT.limit({ key: `mentions:${me.id}` })).success) return json({ error: 'busy' }, 429);
  const member = await lookup(env, me.id);
  if (!member.ok) return json({ error: 'join' }, member.status === 404 ? 403 : 502);
  return json(await mentions(env, await member.json()));
}

const presence = (env) => env.PRESENCE.get(env.PRESENCE.idFromName('bot'));

// The public status page. Answering at all means the pages load; the database is what its forms and dashboard need.
async function health(env) {
  const started = Date.now();
  const [bot, database, discord, site] = await Promise.allSettled([
    presence(env).fetch('https://presence/status').then((res) => res.json()),
    env.DB.prepare('SELECT 1').first(),
    fetch('https://discord.com/api/v10/gateway', { signal: AbortSignal.timeout(4000) }).then((res) => { if (!res.ok) throw new Error(String(res.status)); }),
    readSite(env),
  ]);
  if (bot.status === 'rejected') console.error('status: bot', bot.reason);
  if (database.status === 'rejected') console.error('status: database', database.reason);
  if (discord.status === 'rejected') console.error('status: discord', discord.reason);
  const applications = database.status === 'fulfilled' && site.status === 'fulfilled' ? site.value.applications : null;
  return Response.json({
    website: database.status === 'fulfilled',
    database: database.status === 'fulfilled',
    discord: discord.status === 'fulfilled',
    bot: bot.status === 'fulfilled' ? bot.value : { online: false, since: null, closed: null },
    applications: applications && { on: applications.on, closed: applications.closed },
    took: Date.now() - started,
    checked: new Date().toISOString(),
  }, { headers: { 'cache-control': 'public, max-age=30' } });
}

// Connects an open page to the news of worker/live.ts. The news says only that something changed, so everyone who is signed in may have it.
async function listen(request, env) {
  if (request.headers.get('upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
  if (request.headers.get('origin') !== new URL(request.url).origin) return json({ error: 'failed' }, 403);
  const me = await session(request, env);
  if (!me) return json({ error: 'signin' }, 401);
  if (!(await env.SAVE_LIMIT.limit({ key: `live:${me.id}` })).success) return json({ error: 'busy' }, 429);
  return presence(env).fetch(new Request(`https://presence/live?user=${me.id}`, { headers: { upgrade: 'websocket' } }));
}

async function respond(request, env, ctx) {
  const url = new URL(request.url);
  const take = request.method === 'POST' && { '/submit': submit, '/edit': editApplication, '/edit/request': requestEdit, '/appeals/send': appeal, '/leave/send': leave, '/leave/withdraw': takeBack, '/verify/check': verify }[url.pathname];
  if (take) return take(request, env, ctx).catch((error) => { console.error(error); return json({ error: 'failed' }, 500); });
  if (request.method === 'POST' && url.pathname === '/interactions') return interactions(request, env, ctx);
  if (request.method === 'GET' && url.pathname === '/mentions') return mentionable(request, env).catch((error) => { console.error(error); return json({ error: 'failed' }, 502); });
  if (request.method === 'GET' && url.pathname.startsWith('/mentions/picture/')) return picture(url.pathname).catch((error) => { console.error(error); return new Response('Bad gateway', { status: 502 }); });
  if (request.method === 'GET' && url.pathname === '/live') return listen(request, env).catch((error) => { console.error(error); return json({ error: 'failed' }, 502); });
  if (request.method === 'GET' && url.pathname === '/dashboard/access') return mayOpen(env, await session(request, env));
  if ((request.method === 'GET' || request.method === 'POST') && url.pathname === '/settings/me') return preferences(request, env, await session(request, env)).catch((error) => { console.error(error); return json({ error: 'failed' }, 500); });
  if ((request.method === 'GET' || request.method === 'POST') && url.pathname === '/talk') return talk(request, env, await session(request, env)).catch((error) => { console.error(error); return json({ error: 'failed' }, 500); });
  if ((request.method === 'GET' || request.method === 'POST') && url.pathname === '/support/chat') return support(request, env, await session(request, env), (work) => ctx.waitUntil(work));
  if ((request.method === 'GET' || request.method === 'POST') && url.pathname === '/dashboard/support') {
    const me = await session(request, env);
    if (!me) return json({ error: 'signin' }, 401);
    const staff = await maySupport(env, me).catch((error) => { console.error(error); return null; });
    if (!staff) return json({ error: 'access' }, 403);
    return staffSupport(request, env, staff).catch((error) => { console.error(error); return json({ error: 'failed' }, 500); });
  }
  if (url.pathname === '/dashboard/settings' || (request.method === 'POST' && ['/dashboard/post', '/dashboard/act', '/dashboard/messages'].includes(url.pathname)) || (request.method === 'GET' && places.some((place) => url.pathname === `/dashboard/${place}`))) return dashboard(request, env, await session(request, env));
  if (request.method !== 'GET') return new Response('Method not allowed', { status: 405 });
  try {
    if (['/login', '/callback', '/apply'].includes(url.pathname) && !(await env.SIGNIN_LIMIT.limit({ key: request.headers.get('cf-connecting-ip') ?? '' })).success) return problem('busy', pageOf(goBack(url) ?? cookie(request, COOKIE).split('.')[2]));
    if (url.pathname === '/site.json') {
      ctx.waitUntil(countVisit(env).catch((error) => console.error('visit', error)));
      return Response.json(await readSite(env), { headers: { 'cache-control': 'public, max-age=60' } });
    }
    if (url.pathname === '/updates.json') return await updates(ctx);
    if (url.pathname === '/contributors.json') return await contributors(ctx);
    if (url.pathname === '/status.json') return await health(env);
    if (url.pathname === '/news.json') { await ready(env); return await news(env); }
    if (url.pathname === '/team.json') return await team(env, ctx);
    if (url.pathname === '/staff/me') return await status(request, env);
    if (url.pathname === '/staff/edit') return await editState(request, env);
    if (url.pathname === '/edit') return await openEdit(request, env);
    if (url.pathname === '/appeals/me') {
      const me = await session(request, env);
      if (!me) return json({ name: null, cases: [] });
      const [found, member] = await Promise.all([mine(env, me), lookup(env, me.id)]);
      // Someone outside the server sees the names that everyone in it sees
      return json(await named(env, member.ok ? await member.json() : { user: { id: me.id }, roles: [] }, found).catch((error) => { console.error('mentions', error); return found; }));
    }
    if (url.pathname === '/leave/me') {
      const me = await session(request, env);
      if (!me) return json({ error: 'signin' }, 401);
      const [found, member] = await Promise.all([myLeave(env, me), lookup(env, me.id)]);
      if (!found) return json({ error: 'access' }, 403);
      return json(member.ok ? await named(env, await member.json(), found).catch((error) => { console.error('mentions', error); return found; }) : found);
    }
    if (url.pathname === LEAVE) return redirect(`${DASHBOARD}#my-leave`);
    // Another website can't sign anyone out.
    if (url.pathname === '/logout') return redirect(goBack(url) ?? START, request.headers.get('sec-fetch-site') === 'cross-site' ? undefined : meCookie('', 0));
    if (url.pathname === '/apply') return await apply(request, env);
    if (url.pathname === '/gateway') return await presence(env).fetch(request);
    if (url.pathname === '/login') return await login(url, env);
    if (url.pathname === '/callback') {
      const response = await callback(url, request, env);
      // Each sign-in works once.
      response.headers.append('set-cookie', `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`);
      return response;
    }
  } catch (error) {
    console.error(error);
    return ['/staff/me', '/appeals/me', '/leave/me', '/team.json'].includes(url.pathname) ? json({ error: 'Something went wrong' }, 500) : problem('ours');
  }
  // Files of the website are served before this code runs, so this address is on neither side.
  const notFound = await env.ASSETS.fetch(new URL('/404', url));
  return new Response(notFound.body, { status: 404, headers: notFound.headers });
}

const handler = {
  // Every minute: what is due, such as reminders. Every 15 minutes: keeps the bot online and its commands up to date.
  async scheduled(event, given) {
    const { env, news } = watch(given);
    try {
      if (event.cron === '* * * * *') return await runJobs(env);
      await Promise.all([tick(env), countMembers(env).catch((error) => console.error('members', error))]);
    } finally {
      await tell(given, news);
    }
  },
  async fetch(request, given, ctx) {
    const { env, news } = watch(given);
    // Some work goes on after the answer, and only then it is written down
    const later = { waitUntil: (work) => ctx.waitUntil(Promise.resolve(work).finally(() => tell(given, news))) };
    const answer = await respond(request, env, later);
    if (news.size) ctx.waitUntil(tell(given, news));
    if (answer.webSocket) return answer;
    const secured = new Response(answer.body, answer);
    for (const [name, value] of Object.entries(security)) if (!secured.headers.has(name)) secured.headers.set(name, value);
    return secured;
  },
};

export default handler;
