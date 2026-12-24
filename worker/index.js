import { icons } from '../src/lib/icons.ts';

const API = 'https://discord.com/api/v10';
// Where the staff application starts. The website itself is at /.
const START = '/staff';
const COOKIE = '__Host-apply';
const enc = new TextEncoder();

const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const random = () => b64(crypto.getRandomValues(new Uint8Array(32)));
const hmacKey = (env) => crypto.subtle.importKey('raw', enc.encode(env.SIGNING_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);

// kind 'proof' goes to staff with an application, 'session' stays in the applicant's browser.
async function signPass(env, user, kind = 'proof') {
  const body = b64(enc.encode(JSON.stringify({ id: user.id, name: user.username, at: Date.now(), kind })));
  return `${body}.${b64(await crypto.subtle.sign('HMAC', await hmacKey(env), enc.encode(body)))}`;
}

async function readPass(env, pass, kind = 'proof') {
  try {
    const [body, sig] = String(pass).split('.');
    if (!(await crypto.subtle.verify('HMAC', await hmacKey(env), unb64(sig), enc.encode(body)))) return null;
    const data = JSON.parse(new TextDecoder().decode(unb64(body)));
    return (data.kind ?? 'proof') === kind ? data : null;
  } catch {
    return null;
  }
}

const LOGO = '<svg viewBox="0 0 713 454" role="img" aria-label="Automata Devs"><path fill="currentColor" d="M531 447C526 445 467 343 469 341C469 340 480 336 493 331C518 321 543 310 564 300C579 293 575 290 594 322C621 365 646 406 658 426C664 435 670 445 671 446L672 449L603 449C541 449 534 449 531 447ZM57 432C-18 426 -11 368 72 313C82 306 86 304 79 310C2 369 32 401 145 381C170 377 204 369 274 352C443 310 633 218 664 165C674 148 657 136 621 136C608 136 615 134 632 133C712 127 732 160 677 208C623 254 540 297 420 340C410 344 387 352 369 359C337 371 304 381 271 391C262 393 242 399 228 403C148 427 97 435 57 432ZM101 369C101 368 116 341 134 309C163 258 191 208 208 178C214 166 274 60 280 49C287 38 293 31 298 30C302 29 413 29 417 30C424 31 428 37 465 100C474 115 492 146 504 168C537 225 542 233 542 234C541 235 491 258 476 264C447 277 441 279 439 278C439 277 432 265 424 250C395 197 358 132 358 132C357 132 352 140 347 150C341 161 328 184 319 202C309 219 289 257 273 286C258 315 244 339 244 340C242 341 200 352 178 357C146 364 101 371 101 369ZM582 136C576 99 561 83 526 77C513 75 513 75 522 73C560 68 575 53 582 14L584 4L584 10C590 52 608 70 647 74C655 74 653 75 640 78C604 84 592 97 584 140L583 144L582 136Z"/></svg>';

const svg = (name, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="${icons[name]}"/></svg>`;

function page(title, text, link, label, status = 200, checkAgain = false, extra = '', icon) {
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#1C1D20"><title>${title}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,800&display=swap">
<style>*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;grid-template-rows:auto 1fr;background:#FDF8ED;color:#1C1D20;font:18px/1.5 'Bricolage Grotesque',sans-serif}
header{background:#1C1D20;color:#FDF8ED;display:grid;place-items:center;padding:44px 32px}header svg{display:block;width:min(52vw,220px);height:auto}
main{width:100%;max-width:624px;margin:0 auto;padding:40px 32px 56px}
h1{font-size:clamp(36px,9.5vw,60px);line-height:1;letter-spacing:-.025em;font-weight:800;margin:0 0 18px;text-wrap:balance}p{color:#5C5A54;margin:0 0 28px;text-wrap:pretty}
a{color:#1C1D20;font-weight:600;text-underline-offset:3px}a:focus-visible{outline:3px solid #1C1D20;outline-offset:3px}
.i{display:block;width:64px;height:64px;margin:0 0 20px -6px}
.b,.s{display:block;text-align:center;text-decoration:none;padding:15px 24px;border-radius:6px;border:1.5px solid #1C1D20}.b{background:#1C1D20;color:#FDF8ED;transition:transform .12s}.b:active{transform:scale(.98)}.s{margin-top:12px}
ol{list-style:none;counter-reset:n;margin:36px 0 0;padding:0}li{counter-increment:n;display:flex;gap:18px;padding:14px 0;border-top:1.5px solid #D9D3C4}li::before{content:counter(n);font-weight:800;min-width:1ch}
dl{margin:0 0 28px}dl div{display:flex;flex-wrap:wrap;gap:2px 18px;justify-content:space-between;padding:14px 0;border-top:1.5px solid #D9D3C4}dt{color:#5C5A54}dd{margin:0;font-weight:600;overflow-wrap:anywhere}
.r{margin:0 0 32px}.r details,.r h2{border-top:1.5px solid #D9D3C4;padding:16px 0}.r summary{list-style:none;cursor:pointer;display:grid;grid-template-columns:auto 1fr auto;gap:0 16px;font-size:22px;line-height:1.25;font-weight:600}.r summary::-webkit-details-marker{display:none}.r summary svg{grid-area:1/1/3;align-self:center;width:32px;height:32px}.r summary .p{grid-area:1/3/3;width:20px;height:20px}.r details[open] .p{clip-path:inset(42% 0)}.r summary span{grid-column:2;font-size:16px;line-height:1.45;font-weight:400;color:#5C5A54;margin-top:4px}.r summary:focus-visible{outline:3px solid #1C1D20;outline-offset:3px}
.r h2{font-size:22px;line-height:1.25;margin:0;padding-bottom:0}.r h3{font-size:16px;margin:18px 0 4px}.r ul{margin:0;padding:0 0 0 20px;color:#5C5A54}.r li{display:list-item;padding:3px 0;border:0}.r li::before{content:none}
small{display:block;font-size:15px;line-height:1.45;color:#5C5A54;padding-top:16px;border-top:1.5px solid #D9D3C4}
@media(min-width:860px){body{grid-template:1fr/1fr 1fr}header{position:sticky;top:0;height:100svh}header svg{width:min(34vw,440px)}main{align-self:center;padding:56px}}
@media(prefers-reduced-motion:reduce){.b{transition:none}}</style></head>
<body><header>${LOGO}</header><main>${icon ? svg(icon, 'i') : ''}<h1>${title}</h1>${text}<a class="b" href="${link}">${label}</a>${checkAgain ? '<a class="s" href="/apply">I’ve joined, check again</a>' : ''}${extra}</main></body></html>`, {
    status,
    headers: {
      'content-type': 'text/html;charset=utf-8',
      'cache-control': 'no-store',
      'referrer-policy': 'no-referrer',
      'content-security-policy': "default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; frame-ancestors 'none'; base-uri 'none'",
    },
  });
}

// What each role in the form does. Shown on /roles, on the status page and in the bot's DMs.
const ROLES = [
  { name: 'Moderator', icon: 'gavel', about: 'Keeps the chats safe and friendly.',
    job: ['Watch the chats and handle reports', 'Apply the server rules, with a warning, timeout or ban when needed', 'Calm arguments down before they get worse'],
    need: ['You know the server rules well', 'You stay calm and fair, also with friends'],
    expect: ['Write down why you took action, so the team can follow it', 'Ask the team when you’re not sure'] },
  { name: 'Community Manager', icon: 'welcome', about: 'Makes the server a good place to join and stay.',
    job: ['Welcome new members and help them find their way', 'Start conversations and collect feedback', 'Tell the team what members need'],
    need: ['You like talking with people and you’re patient', 'You can write clear, friendly messages'],
    expect: ['Be active in the chats, not only in staff channels', 'Bring feedback and ideas to the team'] },
  { name: 'Event Host', icon: 'event', about: 'Plans and runs events for members.',
    job: ['Come up with events, such as game nights and dev challenges', 'Announce them on time and explain how to join', 'Host the event and keep it fun and fair'],
    need: ['You can plan ahead and keep to a schedule', 'You’re comfortable leading a group'],
    expect: ['Agree on each event with the team first', 'Be there for the events you host, or find a replacement'] },
  { name: 'Content and Social Media', icon: 'promote', about: 'Shows the community to the outside world.',
    job: ['Write posts and make images or short videos', 'Share member projects, with their permission', 'Keep our social accounts active'],
    need: ['You can write or design, and you can show an example', 'You know how at least one social platform works'],
    expect: ['Have the team check posts before they go out', 'Only use material that we’re allowed to use'] },
  { name: 'Partnership Manager', icon: 'partner', about: 'Finds communities and projects to work with.',
    job: ['Look for servers and projects that fit ours', 'Contact them and discuss what a partnership looks like', 'Keep in touch with current partners'],
    need: ['You write politely and professionally', 'You can judge whether a partner is trustworthy'],
    expect: ['Get the team’s approval before you promise anything', 'Never send spam or mass messages'] },
];
const EVERYONE = {
  need: ['You’re at least 13 and old enough to use Discord in your country', 'You’re a member of our Discord server', 'You agree to the server rules and the staff terms', 'Staff experience helps, but you don’t need it'],
  expect: ['Help for about the hours you choose in your application', 'Tell the team when you’re away or want to stop', 'Keep staff chats, reports and personal information private', 'All roles are volunteer and unpaid'],
};
// Also matches server roles with extra text, such as "Trial Moderator".
const guide = (role) => ROLES.find((r) => String(role ?? '').toLowerCase().includes(r.name.toLowerCase()));
const PARTS = [['job', 'Your job'], ['need', 'What you need'], ['expect', 'What we expect']];
const guideHtml = (r) => PARTS.filter(([key]) => r[key]).map(([key, title]) => `<h3>${title}</h3><ul>${r[key].map((line) => `<li>${line}</li>`).join('')}</ul>`).join('');
const guideText = (r) => `**${r.name}:** ${r.about}\n${PARTS.map(([key, title]) => `\n**${title}**\n${r[key].map((line) => `- ${line}`).join('\n')}`).join('\n')}`;
const rolesPage = () => page('What each role does', `<p>Pick the role that fits you best. You can apply for one role at a time.</p><div class="r">${ROLES.map((r) => `<details><summary>${svg(r.icon)}${r.name}<span>${r.about}</span>${svg('plus', 'p')}</summary>${guideHtml(r)}</details>`).join('')}<h2>For every role</h2>${guideHtml(EVERYONE)}</div>`, '/apply', 'Start application', 200, false, '', 'roles');

const esc = (text) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const who = (me) => `<small>Signed in as ${esc(me.name)}. <a href="/logout">Sign out</a></small>`;
const home = (me) => page('Apply to the Automata Devs staff team', `<p>Staff applications are open to members of our Discord server.${me ? '' : ' Already applied? Sign in to see your status.'}</p>`, me ? '/apply' : '/login', me ? 'Start application' : 'Continue with Discord', 200, false,
  `<a class="s" href="/roles">See what each role does</a><ol>${me ? '' : '<li>Sign in with Discord</li>'}<li>We check that you’re in the server</li><li>Fill in the form, about 5 minutes</li></ol>${me ? who(me) : '<small>We only read your username, your user ID and your membership in our server. We can’t post or see your messages. Our bot sends you a DM about your application.</small>'}`, 'apply');
const retry = (text) => page('That didn’t work', `<p>${text}</p>`, '/login', 'Try again', 502, false, '', 'error');

const ME = '__Host-me';
const cookie = (request, name) => (request.headers.get('cookie') ?? '').split('; ').find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1) ?? '';
const meCookie = (value, age = 180 * 86400) => `${ME}=${value}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;
const session = (request, env) => readPass(env, cookie(request, ME), 'session');
const toHome = (setCookie) => new Response(null, { status: 302, headers: { location: START, 'set-cookie': setCookie, 'cache-control': 'no-store' } });
const latest = (env, userId) => env.DB.prepare('SELECT decision, role FROM applications WHERE user_id = ? ORDER BY rowid DESC LIMIT 1').bind(userId).first();

// The start page: shows where a signed-in applicant's application stands.
async function status(request, env) {
  const me = await session(request, env);
  const row = me && (await latest(env, me.id));
  if (!row) return home(me);
  const foot = `<div style="margin-top:28px">${who(me)}</div>`;
  const server = [env.INVITE_URL, 'Open the server', 200, false, foot];
  if (row.decision === 'denied') return page('Not this time', '<p>Your last application wasn’t accepted, but it’s not the end of the world. If we gave a reason, it’s in your DM from our bot.</p><p>Improve your answers and apply again whenever you’re ready.</p>', '/apply', 'Apply again', 200, false, foot, 'apply');
  if (row.decision === 'blacklisted') return page('You can’t apply', '<p>Your application was denied, and the team decided that you can’t apply again. If you think this is a mistake, contact a moderator in the server.</p>', ...server, 'blocked');
  if (row.decision === 'fired') return page('You’re not on the team anymore', '<p>The team removed you from the staff team. If we gave a reason, it’s in your DM from our bot.</p><p>You’re welcome to apply again whenever you’re ready.</p>', '/apply', 'Apply again', 200, false, foot, 'roles');
  if (row.decision === 'fired_blocked') return page('You’re not on the team anymore', '<p>The team removed you from the staff team, and you can’t apply again. If you think this is a mistake, contact a moderator in the server.</p>', ...server, 'blocked');
  const r = guide(row.role);
  if (row.decision) return page('You’re in!', `<p>Your application was approved. The team will contact you on Discord with the next steps.</p>${row.role ? `<dl><div><dt>Your role</dt><dd>${esc(row.role)}</dd></div></dl>` : ''}${r ? `<div class="r"><p>${r.about}</p>${guideHtml(r)}</div>` : ''}`, ...server, 'success');
  return page('You’ve applied', '<p>We have your application and we’re reviewing it. Our bot will send you a Discord DM when there’s a decision.</p>', ...server, 'pending');
}

async function login(url, env) {
  const state = random();
  const verifier = random();
  const target = new URL('https://discord.com/oauth2/authorize');
  target.search = new URLSearchParams({
    response_type: 'code', client_id: env.DISCORD_CLIENT_ID, scope: 'identify guilds.members.read',
    redirect_uri: `${url.origin}/callback`, state, code_challenge_method: 'S256',
    code_challenge: b64(await crypto.subtle.digest('SHA-256', enc.encode(verifier))),
  });
  return new Response(null, {
    status: 302,
    headers: { location: target.href, 'set-cookie': `${COOKIE}=${state}.${verifier}; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Lax`, 'cache-control': 'no-store' },
  });
}

async function callback(url, request, env) {
  const saved = (request.headers.get('cookie') ?? '').split('; ').find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) ?? '';
  const [state, verifier] = saved.split('.');
  const code = url.searchParams.get('code');
  if (!code || !verifier || state !== url.searchParams.get('state')) return retry('The Discord sign-in was cancelled or took too long.');

  const tokenResponse = await fetch(`${API}/oauth2/token`, {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'authorization_code', client_id: env.DISCORD_CLIENT_ID, code, redirect_uri: `${url.origin}/callback`, code_verifier: verifier }),
  });
  if (!tokenResponse.ok) {
    console.error('token exchange', tokenResponse.status);
    return retry('Discord didn’t complete the sign-in. Wait a moment and try again.');
  }
  const headers = { authorization: `Bearer ${(await tokenResponse.json()).access_token}` };
  return enter(url, request, env, await fetch(`${API}/users/@me/guilds/${env.GUILD_ID}/member`, { headers }));
}

// Remembered applicants skip the Discord sign-in: the bot checks that they're still in the server.
async function apply(url, request, env) {
  const me = await session(request, env);
  if (!me) return new Response(null, { status: 302, headers: { location: '/login' } });
  return enter(url, request, env, await fetch(`${API}/guilds/${env.GUILD_ID}/members/${me.id}`, { headers: { authorization: `Bot ${env.DISCORD_BOT_TOKEN}` } }));
}

// Opens the form for a member, or the start page when they have an open application or a decision.
async function enter(url, request, env, member) {
  if (member.status === 404) {
    return page('Join the server first', '<p>You need to be a member of the Automata Devs server to apply. Join it, then come back and check again.</p>', env.INVITE_URL, 'Join the server', 200, true, '', 'discord');
  }
  if (!member.ok) {
    console.error('member lookup', member.status);
    return retry('Discord couldn’t confirm your membership. Wait a moment and try again.');
  }
  const { user } = await member.json();
  const row = await latest(env, user.id);
  const remember = meCookie(await signPass(env, user, 'session'));
  // Someone who was denied or removed sees that page once per device before they can apply again.
  if (row && (!['denied', 'fired'].includes(row.decision) || (await session(request, env))?.id !== user.id)) return toHome(remember);
  const form = new URL(env.FORM_URL);
  form.search = new URLSearchParams({ [env.FIELD_USERNAME]: user.username, [env.FIELD_USER_ID]: user.id, [env.FIELD_PASS]: `${url.origin}/verify?pass=${await signPass(env, user)}` });
  const response = new Response(null, {
    status: 302,
    headers: { location: form.href, 'set-cookie': `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' },
  });
  response.headers.append('set-cookie', remember);
  return response;
}

// Opened by staff from an application, to compare with the username and ID in it.
async function verify(url, env) {
  const pass = await readPass(env, url.searchParams.get('pass'));
  if (!pass) return page('Not verified', '<p>This proof is not genuine. Treat the application as unchecked.</p>', env.INVITE_URL, 'Open the server', 400, false, '', 'error');
  return page('Verified member', `<p>The username and user ID must match the application.</p><dl><div><dt>Username</dt><dd>${pass.name}</dd></div><div><dt>User ID</dt><dd>${pass.id}</dd></div><div><dt>Checked</dt><dd>${new Date(pass.at).toUTCString()}</dd></div></dl>`, `https://discord.com/users/${pass.id}`, 'Open Discord profile', 200, false, '', 'success');
}

// Form answers shown to reviewers, by Jotform field name.
const ANSWERS = [
  ['q27_whichRole', 'Role'], ['q26_timeZone', 'Time zone'], ['q11_q11_radio9', 'Hours per week'],
  ['q13_q13_textarea11', 'Staff experience'], ['q14_q14_textarea12', 'Why they want to join'], ['q15_q15_textarea13', 'Two members are arguing. What do they do?'],
  ['q16_q16_textarea14', 'Dev experience'], ['q17_q17_textarea15', 'Anything else'],
];
const cut = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);
const json = (body, status = 200) => Response.json(body, { status });
const whisper = (content) => json({ type: 4, data: { content, flags: 64 } });

const bot = (env, path, body) => fetch(`${API}${path}`, {
  method: 'POST',
  headers: { authorization: `Bot ${env.DISCORD_BOT_TOKEN}`, 'content-type': 'application/json' },
  body: JSON.stringify(body),
});

async function dm(env, userId, content) {
  const channel = await bot(env, '/users/@me/channels', { recipient_id: userId });
  if (!channel.ok) return false;
  return (await bot(env, `/channels/${(await channel.json()).id}/messages`, { content, allowed_mentions: { parse: [] } })).ok;
}

async function removeSubmission(env, submissionId, proofId) {
  if (!env.JOTFORM_API_KEY || !submissionId) return false;
  const url = `https://eu-api.jotform.com/submission/${submissionId}`;
  const headers = { APIKEY: env.JOTFORM_API_KEY };
  const found = await fetch(url, { headers });
  // Anyone can call /submit with any submission ID, so only delete the one that holds this proof.
  if (!found.ok || !(await found.text()).includes(proofId)) return false;
  return (await fetch(url, { method: 'DELETE', headers })).ok;
}

// Jotform calls this for each submission. Only the signed proof is trusted: it names the applicant and works once.
async function submit(request, env) {
  if (!env.DISCORD_BOT_TOKEN || !env.CHANNEL_ID) return new Response('Bot is not set up', { status: 503 });
  let form, answers;
  try {
    form = await request.formData();
    answers = JSON.parse(form.get('rawRequest'));
  } catch {
    return new Response('Bad request', { status: 400 });
  }
  const proof = String(answers?.[`q37_${env.FIELD_PASS}`] ?? '').split('pass=')[1];
  const pass = await readPass(env, proof);
  if (!pass) return new Response('No valid proof', { status: 403 });
  const id = proof.split('.')[1];
  const added = await env.DB.prepare('INSERT OR IGNORE INTO applications (id, user_id, submission_id) VALUES (?, ?, ?)').bind(id, pass.id, String(form.get('submissionID') ?? '').match(/^\d+$/)?.[0] ?? null).run();
  if (!added.meta.changes) return new Response('Already applied');

  const fields = ANSWERS.map(([key, name]) => ({ name, value: cut(String(answers[key] ?? '').trim(), 900) })).filter((f) => f.value);
  const posted = await bot(env, `/channels/${env.CHANNEL_ID}/messages`, {
    content: `New staff application from <@${pass.id}>`,
    embeds: [{ title: cut(pass.name, 200), description: `User ID: ${pass.id}`, color: 0xfdf8ed, fields }],
    components: [{ type: 1, components: [
      { type: 2, style: 3, label: 'Approve', custom_id: `approve:${id}` },
      { type: 2, style: 4, label: 'Deny', custom_id: `deny:${id}` },
    ] }],
    allowed_mentions: { parse: [] },
  });
  if (!posted.ok) {
    console.error('channel message', posted.status, await posted.text());
    await env.DB.prepare('DELETE FROM applications WHERE id = ?').bind(id).run();
    return new Response('Discord refused the message', { status: 502 });
  }
  const r = guide(answers.q27_whichRole);
  await dm(env, pass.id, `Thanks for applying to the **Automata Devs** staff team! We’ve received your application. I’ll message you here when there’s a decision.${r ? `\n\nThis is the role you applied for.\n\n${guideText(r)}` : ''}\n\nAll roles: <${new URL(request.url).origin}/roles>`);
  return new Response('OK');
}

const COMMANDS = [{
  name: 'fire', description: 'Remove someone from the staff team', default_member_permissions: String(0x10000020),
  options: [
    { type: 6, name: 'user', description: 'Who to remove', required: true },
    { type: 5, name: 'can_apply_again', description: 'Can they apply again? Default: yes' },
    { type: 3, name: 'reason', description: 'They see this in their DM', max_length: 1000 },
    { type: 8, name: 'role', description: 'Role to take away. Only needed if this bot didn’t give it' },
  ],
}];
const ADMIN = 0x8n;
// Why the bot can't give or take the role, or undefined when it can.
const locked = (env, role) => {
  if (role.managed || role.id === env.GUILD_ID) return 'Discord doesn’t let anyone give or take it';
  if (BigInt(role.permissions ?? -1) & ADMIN) return 'it has Administrator';
};
// Whether the role is above the bot's own highest role.
async function above(env, role) {
  const get = async (path) => {
    const res = await fetch(`${API}/guilds/${env.GUILD_ID}${path}`, { headers: { authorization: `Bot ${env.DISCORD_BOT_TOKEN}` }, signal: AbortSignal.timeout(1500) });
    if (!res.ok) throw new Error(`role check ${res.status}`);
    return res.json();
  };
  try {
    const [me, all] = await Promise.all([get(`/members/${env.DISCORD_CLIENT_ID}`), get('/roles')]);
    return role.position >= Math.max(0, ...all.filter((r) => me.roles.includes(r.id)).map((r) => r.position));
  } catch (error) {
    // Discord refuses such a role itself, and then the staff member gets a note
    console.warn(String(error));
    return false;
  }
}

// Runs /fire and returns the private answer for the person who used it.
async function fire(event, env, origin) {
  const option = Object.fromEntries(event.data.options.map((o) => [o.name, o.value]));
  const { users = {}, members = {}, roles = {} } = event.data.resolved ?? {};
  const target = `<@${option.user}>`;
  if (option.user === event.member.user.id) return 'You can’t fire yourself.';
  if (users[option.user]?.bot) return 'That’s a bot.';
  if (BigInt(members[option.user]?.permissions ?? 0) & ADMIN) return `${target} has Administrator, so I won’t touch their roles. Remove them by hand.`;
  const why = option.role && locked(env, roles[option.role]);
  if (why) return `I can’t take <@&${option.role}>, because ${why}.`;

  const current = await env.DB.prepare("SELECT id, decision, role_id FROM applications WHERE user_id = ? AND (decision IS NULL OR (decision <> 'denied' AND decision <> 'fired'))").bind(option.user).first();
  if (current && !current.decision) return `${target} has an open application. Decide on that one first.`;
  const roleId = option.role ?? (current?.decision === 'approved' ? current.role_id : null);
  // Approved before roles were saved: take them off the team, and leave their roles to the staff
  if (!roleId && current?.decision !== 'approved') return `${target} isn’t on the team as far as I know. To remove them anyway, run the command again and fill in \`role\`.`;

  const reason = option.reason?.trim();
  const taken = roleId && await fetch(`${API}/guilds/${env.GUILD_ID}/members/${option.user}/roles/${roleId}`, { method: 'DELETE', headers: { authorization: `Bot ${env.DISCORD_BOT_TOKEN}`, 'x-audit-log-reason': `Removed from staff by ${event.member.user.id}` } });
  // 404: they already left the server
  if (taken && !taken.ok && taken.status !== 404) return `I couldn’t take <@&${roleId}> from ${target}, so I changed nothing. I need the Manage Roles permission, and my own role must be above that role.`;

  const again = option.can_apply_again ?? true;
  const status = again ? 'fired' : 'fired_blocked';
  const id = current?.id ?? `fire-${event.id}`;
  await (current
    ? env.DB.prepare('UPDATE applications SET decision = ?, decided_by = ? WHERE id = ?').bind(status, event.member.user.id, id)
    : env.DB.prepare('INSERT INTO applications (decision, decided_by, id, user_id) VALUES (?, ?, ?, ?)').bind(status, event.member.user.id, id, option.user)).run();

  const because = reason ? `\n**Reason:** ${reason}` : '';
  const logged = await bot(env, `/channels/${env.CHANNEL_ID}/messages`, {
    content: `${target} was **removed from the team** by <@${event.member.user.id}>\nRole taken: ${roleId ? `<@&${roleId}>` : 'none'}\nCan apply again: ${again ? 'yes' : 'no'}${because}`,
    components: again ? [] : [{ type: 1, components: [{ type: 2, style: 2, label: 'Remove from blacklist', custom_id: `unblock:${id}` }] }],
    allowed_mentions: { parse: [] },
  });
  const told = await dm(env, option.user, `You’ve been removed from the **Automata Devs** staff team. ${again ? `You’re welcome to apply again: ${origin}${START}` : 'You can’t apply again. If you think this is a mistake, contact a moderator in the server.'}${reason ? `\n${because}` : ''}`);
  const kept = (members[option.user]?.roles ?? []).map((r) => `<@&${r}>`).join(' ');
  return `${target} is off the team.${!roleId && kept ? ` I didn’t take a role, because I don’t know which one was for staff. They still have: ${kept}. Remove the staff role by hand.` : ''}${told ? '' : ' I couldn’t DM them, so please tell them yourself.'}${logged.ok ? '' : ' I couldn’t post this in the staff channel.'}`;
}

async function interactions(request, env, ctx) {
  const body = await request.text();
  const hex = (s) => Uint8Array.from((s ?? '').match(/../g) ?? [], (h) => parseInt(h, 16));
  const key = await crypto.subtle.importKey('raw', hex(env.DISCORD_PUBLIC_KEY), 'Ed25519', false, ['verify']);
  const signed = enc.encode((request.headers.get('x-signature-timestamp') ?? '') + body);
  if (!(await crypto.subtle.verify('Ed25519', key, hex(request.headers.get('x-signature-ed25519')), signed).catch(() => false))) return new Response('Bad signature', { status: 401 });

  const event = JSON.parse(body);
  if (event.type === 1) return json({ type: 1 });
  if (event.type === 2) {
    const allowed = BigInt(event.member?.permissions ?? 0);
    if (event.guild_id !== env.GUILD_ID || !(allowed & 0x28n) || !(allowed & 0x10000008n)) return whisper('You need the Manage Server and Manage Roles permissions for this.');
    ctx.waitUntil(fire(event, env, new URL(request.url).origin)
      .catch((error) => { console.error(error); return 'Something went wrong. Check their roles before you try again.'; })
      .then((content) => fetch(`${API}/webhooks/${env.DISCORD_CLIENT_ID}/${event.token}/messages/@original`, {
        method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ content, allowed_mentions: { parse: [] } }),
      })));
    return json({ type: 5, data: { flags: 64 } });
  }
  const [action, id] = (event.data?.custom_id ?? '').split(':');
  if (!['approve', 'deny', 'unblock'].includes(action)) return whisper('I don’t know that button.');
  const permissions = BigInt(event.member?.permissions ?? 0);
  // Administrator or Manage Server
  if (event.guild_id !== env.GUILD_ID || !(permissions & 0x28n)) return whisper('You need the Manage Server permission to decide on applications.');
  // Approving gives a role, so it also takes Administrator or Manage Roles
  if (action === 'approve' && !(permissions & 0x10000008n)) return whisper('You need the Manage Roles permission to approve, because approving gives a role.');
  const by = `<@${event.member.user.id}>`;
  const update = (content, components = []) => json({ type: 7, data: { content, components, embeds: event.message.embeds, allowed_mentions: { parse: [] } } });

  if (action === 'unblock') {
    const freed = await env.DB.prepare("UPDATE applications SET decision = CASE decision WHEN 'fired_blocked' THEN 'fired' ELSE 'denied' END WHERE id = ? AND decision IN ('blacklisted', 'fired_blocked') RETURNING user_id").bind(id).first();
    return freed ? update(`${event.message.content}\n**Removed from the blacklist** by ${by}`) : whisper('This person isn’t on the blacklist anymore.');
  }

  if (event.type === 3) {
    const choice = action === 'approve'
      ? { type: 18, label: 'Role', description: 'They get this role right away.', component: { type: 6, custom_id: 'role', placeholder: 'Choose a role' } }
      : { type: 18, label: 'Can they apply again?', component: { type: 3, custom_id: 'again', options: [
        { label: 'Yes, they can apply again', value: 'yes', default: true },
        { label: 'No, blacklist them', value: 'no', description: 'They can’t send another application.' },
      ] } };
    return json({ type: 9, data: {
      custom_id: `${action}:${id}`, title: action === 'approve' ? 'Approve application' : 'Deny application',
      components: [choice, { type: 18, label: 'Reason (optional)', description: 'The applicant sees this in their DM.', component: { type: 4, custom_id: 'reason', style: 2, required: false, max_length: 1000 } }],
    } });
  }

  const inputs = Object.fromEntries(event.data.components.map((c) => [c.component.custom_id, c.component]));
  const reason = inputs.reason?.value?.trim();
  const roleId = inputs.role?.values?.[0];
  const role = (event.data.resolved ?? inputs.role?.resolved)?.roles?.[roleId];
  if (action === 'approve') {
    if (!role) return whisper('Choose a role first.');
    const why = locked(env, role) ?? ((await above(env, role)) ? 'it’s above my own role. Move my role above it in Server Settings > Roles, or choose another role' : undefined);
    if (why) return whisper(`I can’t give **${role.name}**, because ${why}.`);
  }
  const status = action === 'approve' ? 'approved' : inputs.again?.values?.[0] === 'no' ? 'blacklisted' : 'denied';
  const row = await env.DB.prepare('UPDATE applications SET decision = ?, decided_by = ?, role = ?, role_id = ? WHERE id = ? AND decision IS NULL RETURNING user_id, submission_id').bind(status, event.member.user.id, role?.name ?? null, role ? roleId : null, id).first();
  if (!row) return whisper('Someone already decided on this application.');

  const text = {
    approved: `Good news! Your application to the **Automata Devs** staff team was **approved**. Your role is **${role?.name}**. The team will contact you with the next steps.`,
    denied: `Your application to the **Automata Devs** staff team wasn’t accepted this time. It’s not the end of the world! You can improve your answers and apply again: ${new URL(request.url).origin}${START}`,
    blacklisted: 'Your application to the **Automata Devs** staff team was **denied**, and you can’t apply again. If you think this is a mistake, contact a moderator in the server.',
  }[status] + (reason ? `\n\n**Reason:** ${reason}` : '')
    + (role ? `\n\n${guide(role.name) ? guideText(guide(role.name)) : `What each role does: <${new URL(request.url).origin}/roles>`}` : '');
  const note = (content) => fetch(`${API}/webhooks/${env.DISCORD_CLIENT_ID}/${event.token}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ content, flags: 64, allowed_mentions: { parse: [] } }),
  });
  ctx.waitUntil((async () => {
    if (role) {
      const given = await fetch(`${API}/guilds/${env.GUILD_ID}/members/${row.user_id}/roles/${roleId}`, { method: 'PUT', headers: { authorization: `Bot ${env.DISCORD_BOT_TOKEN}`, 'x-audit-log-reason': `Staff application approved by ${event.member.user.id}` } });
      if (!given.ok) await note(`I couldn’t give <@${row.user_id}> the role <@&${roleId}>. Please give it by hand. I need the Manage Roles permission, and my own role must be above that role in the server settings.`);
    }
    if (!(await dm(env, row.user_id, text))) await note(`I couldn’t DM <@${row.user_id}>. They may have DMs turned off, so please tell them yourself.`);
    if (!role && !(await removeSubmission(env, row.submission_id, id))) await note('I couldn’t delete this application in Jotform. Please delete it there yourself.');
  })());
  const outcome = { approved: `**approved** as <@&${roleId}>`, denied: '**denied**', blacklisted: '**denied and blacklisted**' }[status];
  return update(`Application from <@${row.user_id}> ${outcome} by ${by}${reason ? `\n**Reason:** ${reason}` : ''}`,
    status === 'blacklisted' ? [{ type: 1, components: [{ type: 2, style: 2, label: 'Remove from blacklist', custom_id: `unblock:${id}` }] }] : []);
}

// Shows the bot as online. Refract's relay holds the connection to Discord, so this object can sleep between heartbeats.
export class Presence {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }

  get state() {
    return this.ctx.storage.kv.get('state') ?? { interval: 41250, acked: false, failures: 0 };
  }

  save(change) {
    this.ctx.storage.kv.put('state', { ...this.state, ...change });
  }

  later(ms) {
    return this.ctx.storage.setAlarm(Date.now() + ms);
  }

  async fetch(request) {
    if (new URL(request.url).pathname === '/gateway') {
      const { key } = this.state;
      if (!key || request.headers.get('x-relay-key') !== key) return new Response(null, { status: 403 });
      const { 0: client, 1: server } = new WebSocketPair();
      this.ctx.acceptWebSocket(server, [key]);
      return new Response(null, { status: 101, webSocket: client });
    }
    if ((await this.ctx.storage.getAlarm()) === null) await this.later(0);
    return new Response('OK');
  }

  // Sends a heartbeat, or connects when there is no working connection.
  async alarm() {
    const { key: old, acked, interval, session } = this.state;
    const open = old && this.ctx.getWebSockets(old)[0];
    if (open && acked) {
      this.beat(open);
      return this.later(interval);
    }
    if (open) this.close(open);
    const key = crypto.randomUUID();
    this.save({ key, acked: false });
    await this.later(interval);
    try {
      await this.env.RELAY.open(`${session?.url ?? 'wss://gateway.discord.gg'}/?v=10&encoding=json`, { url: `${this.env.ORIGIN}/gateway`, key });
    } catch (error) {
      console.warn('gateway: could not connect', String(error));
      await this.retry();
    }
  }

  current(ws) {
    const { key } = this.state;
    return key !== undefined && this.ctx.getTags(ws).includes(key);
  }

  async webSocketMessage(ws, data) {
    if (!this.current(ws)) return;
    const { op, d, s, t } = JSON.parse(data);
    const { session } = this.state;
    const online = { since: null, activities: [], status: 'online', afk: false };
    if (s && session) this.save({ session: { ...session, seq: s } });
    if (op === 10) {
      this.save({ interval: d.heartbeat_interval, acked: true });
      await this.later(d.heartbeat_interval * Math.random());
      const token = this.env.DISCORD_BOT_TOKEN;
      ws.send(JSON.stringify(session
        ? { op: 6, d: { token, session_id: session.id, seq: session.seq } }
        : { op: 2, d: { token, intents: 0, properties: { os: 'linux', browser: 'cloudflare', device: 'cloudflare' }, presence: online } }));
    } else if (op === 1) this.beat(ws);
    else if (op === 11) this.save({ acked: true });
    else if (op === 7 || op === 9) {
      // 7: Discord asks for a new connection. 9: the session is gone, unless d is true.
      this.save({ key: undefined, session: op === 7 || d ? session : undefined });
      this.close(ws);
      await this.later(op === 7 ? 0 : 1000 + Math.random() * 4000);
    } else if (t === 'READY') {
      this.save({ failures: 0, session: { id: d.session_id, url: d.resume_gateway_url, seq: s } });
      console.log('gateway: online');
    } else if (t === 'RESUMED') {
      this.save({ failures: 0 });
      ws.send(JSON.stringify({ op: 3, d: online }));
    }
  }

  async webSocketClose(ws, code) {
    if (!this.current(ws)) return;
    console.log('gateway: closed', code);
    // Discord refuses the login, for example after a token reset: don't hammer it
    const refused = [4004, 4010, 4011, 4012, 4013, 4014].includes(code);
    this.save({ key: undefined, ...((refused || [4003, 4007, 4009].includes(code)) && { session: undefined }) });
    return refused ? this.later(3600e3) : this.retry();
  }

  webSocketError(ws) {
    return this.webSocketClose(ws, 1006);
  }

  beat(ws) {
    this.save({ acked: false });
    ws.send(JSON.stringify({ op: 1, d: this.state.session?.seq ?? null }));
  }

  // 4900 keeps the session, so the bot can resume it.
  close(ws) {
    try {
      ws.close(4900);
    } catch {
      // Already closed
    }
  }

  retry() {
    const { failures } = this.state;
    this.save({ failures: failures + 1 });
    return this.later(Math.min(300e3, 1000 * 2 ** failures) * (1 + Math.random()));
  }
}

const presence = (env) => env.PRESENCE.get(env.PRESENCE.idFromName('bot'));

const handler = {
  // Registers the slash commands. Runs only while a cron trigger is set, after COMMANDS changes.
  // Every 15 minutes: makes sure the bot is online. An every-minute trigger registers the slash commands instead.
  async scheduled(event, env) {
    if (event.cron !== '* * * * *') return presence(env).fetch('https://presence/wake');
    const done = await fetch(`${API}/applications/${env.DISCORD_CLIENT_ID}/guilds/${env.GUILD_ID}/commands`, { method: 'PUT', headers: { authorization: `Bot ${env.DISCORD_BOT_TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify(COMMANDS) });
    console.log('commands registered', done.status, await done.text());
  },
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === 'POST' && url.pathname === '/submit') return submit(request, env);
    if (request.method === 'POST' && url.pathname === '/interactions') return interactions(request, env, ctx);
    if (request.method !== 'GET') return new Response('Method not allowed', { status: 405 });
    if (!env.DISCORD_CLIENT_ID) return page('Applications open soon', '<p>The Discord check is still being set up.</p>', env.INVITE_URL, 'Join the server', 503, false, '', 'pending');
    try {
      if (url.pathname === START) return await status(request, env);
      if (url.pathname === '/roles') return rolesPage();
      if (url.pathname === '/logout') return toHome(meCookie('', 0));
      if (url.pathname === '/done') return page('Application sent', '<p>Thanks for applying! Our bot will send you a Discord DM when there’s a decision. Keep direct messages from server members turned on so it can reach you.</p>', env.INVITE_URL, 'Back to the server', 200, false, '', 'success');
      if (url.pathname === '/apply') return await apply(url, request, env);
      if (url.pathname === '/gateway') return await presence(env).fetch(request);
      if (url.pathname === '/login') return await login(url, env);
      if (url.pathname === '/verify') return await verify(url, env);
      if (url.pathname === '/callback') return await callback(url, request, env);
    } catch (error) {
      console.error(error);
      return retry('Something went wrong on our side. Wait a moment and try again.');
    }
    // Files of the website are served before this code runs, so this address is on neither side.
    const notFound = await env.ASSETS.fetch(new URL('/404', url));
    return new Response(notFound.body, { status: 404, headers: notFound.headers });
  },
};
  
export default handler;
