import { canApply, readAnswers } from '../src/lib/application.ts';
import { guide, parts } from '../src/lib/roles.ts';
import { dashboard, readSite } from './dashboard.js';
import { headers as security } from './headers.js';

const API = 'https://discord.com/api/v10';
// Where the staff application starts. The website itself is at /.
const START = '/staff';
const FORM = '/staff/form';
const DASHBOARD = '/dashboard';
const COOKIE = '__Host-apply';
// How long someone stays signed in, in seconds. The privacy policy names it too.
const STAY = 30 * 86400;
const enc = new TextEncoder();

const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const random = () => b64(crypto.getRandomValues(new Uint8Array(32)));
const hmacKey = (env) => crypto.subtle.importKey('raw', enc.encode(env.SIGNING_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);

// Remembers who signed in. Older passes with another kind went to staff inside applications, so those must not sign anyone in.
async function signSession(env, user) {
  const body = b64(enc.encode(JSON.stringify({ id: user.id, name: user.username, at: Date.now(), kind: 'session' })));
  return `${body}.${b64(await crypto.subtle.sign('HMAC', await hmacKey(env), enc.encode(body)))}`;
}

async function readSession(env, pass) {
  try {
    const [body, sig] = pass.split('.');
    if (!(await crypto.subtle.verify('HMAC', await hmacKey(env), unb64(sig), enc.encode(body)))) return null;
    const data = JSON.parse(new TextDecoder().decode(unb64(body)));
    return data.kind === 'session' && Date.now() - data.at < STAY * 1000 ? data : null;
  } catch {
    return null;
  }
}

const guideText = (r) => `**${r.name}:** ${r.about}\n${parts.map(([key, title]) => `\n**${title}**\n${r[key].map((line) => `- ${line}`).join('\n')}`).join('\n')}`;
const ME = '__Host-me';
const cookie = (request, name) => (request.headers.get('cookie') ?? '').split('; ').find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1) ?? '';
const meCookie = (value, age = STAY) => `${ME}=${value}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;
const session = (request, env) => readSession(env, cookie(request, ME));
const redirect = (location, setCookie) => new Response(null, { status: 302, headers: { location, 'cache-control': 'no-store', ...(setCookie && { 'set-cookie': setCookie }) } });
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
    headers: { location: target.href, 'set-cookie': `${COOKIE}=${state}.${verifier}.${url.searchParams.get('to') === 'dashboard' ? 'dashboard' : 'form'}; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Lax`, 'cache-control': 'no-store' },
  });
}

async function callback(url, request, env) {
  const [state, verifier, to] = cookie(request, COOKIE).split('.');
  const page = to === 'dashboard' ? DASHBOARD : START;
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
  const member = await lookup(env, (await who.json()).id);
  if (page === START) return enter(request, env, member);
  if (!member.ok) return problem(member.status === 404 ? 'join' : 'membership', page);
  // Everyone in the server can sign in. What they can open is checked in worker/dashboard.js.
  return redirect(page, meCookie(await signSession(env, (await member.json()).user)));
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

// Takes an application from the form page. Who sends it comes from the session and Discord, never from the form.
async function submit(request, env, ctx) {
  const { origin } = new URL(request.url);
  if (request.headers.get('origin') !== origin) return json({ error: 'failed' }, 403);
  const me = await session(request, env);
  if (!me) return json({ error: 'signin' }, 401);
  if (!(await env.SUBMIT_LIMIT.limit({ key: me.id })).success) return json({ error: 'busy' }, 429);
  // The longest possible application is about 5,000 characters, which always fits in 32 KB.
  if (!(Number(request.headers.get('content-length') ?? NaN) <= 32768)) return json({ error: 'answers' }, 413);
  const answers = readAnswers(await request.json().catch(() => null));
  if (!answers) return json({ error: 'answers' }, 400);
  const member = await lookup(env, me.id);
  if (member.status === 404) return json({ error: 'join' }, 403);
  if (!member.ok) throw new Error(`member lookup ${member.status}`);
  const { user } = await member.json();

  // One statement, so sending twice at once can't add two applications.
  const id = crypto.randomUUID();
  const added = await env.DB.prepare("INSERT INTO applications (id, user_id) SELECT ?1, ?2 WHERE NOT EXISTS (SELECT 1 FROM applications WHERE user_id = ?2 AND (decision IS NULL OR decision NOT IN ('denied', 'fired')))").bind(id, user.id).run();
  if (!added.meta.changes) return json({ error: 'applied' }, 409);

  try {
    const posted = await bot(env, `/channels/${env.CHANNEL_ID}/messages`, {
      content: `New staff application from <@${user.id}>`,
      embeds: [{ title: user.username, description: `User ID: ${user.id}`, color: 0xfdf8ed, fields: answers.fields }],
      components: [{ type: 1, components: [
        { type: 2, style: 3, label: 'Approve', custom_id: `approve:${id}` },
        { type: 2, style: 4, label: 'Deny', custom_id: `deny:${id}` },
      ] }],
      allowed_mentions: { parse: [] },
    });
    if (!posted.ok) throw new Error(`channel message ${posted.status} ${await posted.text()}`);
  } catch (error) {
    // The team never saw it, so they must be able to send it again
    await env.DB.prepare('DELETE FROM applications WHERE id = ?').bind(id).run();
    throw error;
  }
  ctx.waitUntil(dm(env, user.id, `Thanks for applying to the **Automata Devs** staff team! We’ve received your application. I’ll message you here when there’s a decision.\n\nThis is the role you applied for.\n\n${guideText(guide(answers.role))}\n\nAll roles: <${origin}/roles>`));
  return json({ ok: true });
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

  // An old request that someone caught must not run again.
  if (!(Math.abs(Date.now() / 1000 - Number(request.headers.get('x-signature-timestamp'))) < 300)) return new Response('Too old', { status: 401 });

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
  const row = await env.DB.prepare('UPDATE applications SET decision = ?, decided_by = ?, role = ?, role_id = ? WHERE id = ? AND decision IS NULL RETURNING user_id').bind(status, event.member.user.id, role?.name ?? null, role ? roleId : null, id).first();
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

async function respond(request, env, ctx) {
  const url = new URL(request.url);
  if (request.method === 'POST' && url.pathname === '/submit') return submit(request, env, ctx).catch((error) => { console.error(error); return json({ error: 'failed' }, 500); });
  if (request.method === 'POST' && url.pathname === '/interactions') return interactions(request, env, ctx);
  if (url.pathname === '/dashboard/settings' && ['GET', 'POST'].includes(request.method)) return dashboard(request, env, await session(request, env));
  if (request.method !== 'GET') return new Response('Method not allowed', { status: 405 });
  try {
    if (['/login', '/callback', '/apply'].includes(url.pathname) && !(await env.SIGNIN_LIMIT.limit({ key: request.headers.get('cf-connecting-ip') ?? '' })).success) return problem('busy');
    if (url.pathname === '/site.json') return Response.json(await readSite(env), { headers: { 'cache-control': 'public, max-age=60' } });
    if (url.pathname === '/staff/me') return await status(request, env);
    // Another website can't sign anyone out.
    if (url.pathname === '/logout') return redirect(url.searchParams.get('to') === 'dashboard' ? DASHBOARD : START, request.headers.get('sec-fetch-site') === 'cross-site' ? undefined : meCookie('', 0));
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
    return url.pathname === '/staff/me' ? json({ error: 'Something went wrong' }, 500) : problem('ours');
  }
  // Files of the website are served before this code runs, so this address is on neither side.
  const notFound = await env.ASSETS.fetch(new URL('/404', url));
  return new Response(notFound.body, { status: 404, headers: notFound.headers });
}

const handler = {
  // Registers the slash commands. Runs only while a cron trigger is set, after COMMANDS changes.
  // Every 15 minutes: makes sure the bot is online. An every-minute trigger registers the slash commands instead.
  async scheduled(event, env) {
    if (event.cron !== '* * * * *') return presence(env).fetch('https://presence/wake');
    const done = await fetch(`${API}/applications/${env.DISCORD_CLIENT_ID}/guilds/${env.GUILD_ID}/commands`, { method: 'PUT', headers: { authorization: `Bot ${env.DISCORD_BOT_TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify(COMMANDS) });
    console.log('commands registered', done.status, await done.text());
  },
  async fetch(request, env, ctx) {
    const answer = await respond(request, env, ctx);
    if (answer.webSocket) return answer;
    const secured = new Response(answer.body, answer);
    for (const [name, value] of Object.entries(security)) if (!secured.headers.has(name)) secured.headers.set(name, value);
    return secured;
  },
};

export default handler;
