import type { Env } from './env.ts';

const enc = new TextEncoder();
export const b64 = (bytes: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const hmacKey = (env: Env) => crypto.subtle.importKey('raw', enc.encode(env.SIGNING_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);

/** "session" signs someone in on the website. "verify" is the personal link from the button under the rules. One never works as the other. */
type Kind = 'session' | 'verify';
type Pass = { id: string; name: string; avatar?: string | null; at: number; kind: Kind };

/** A signed text that says who someone is. Nobody else can make or change one. */
export async function signPass(env: Env, kind: Kind, user: { id: string; username: string; avatar?: string | null }) {
  const body = b64(enc.encode(JSON.stringify({ id: user.id, name: user.username, avatar: user.avatar ?? null, at: Date.now(), kind })));
  return `${body}.${b64(await crypto.subtle.sign('HMAC', await hmacKey(env), enc.encode(body)))}`;
}

export async function readPass(env: Env, kind: Kind, pass: string, seconds: number): Promise<Pass | null> {
  try {
    const [body, sig] = pass.split('.');
    if (!(await crypto.subtle.verify('HMAC', await hmacKey(env), unb64(sig), enc.encode(body)))) return null;
    const data = JSON.parse(new TextDecoder().decode(unb64(body))) as Pass;
    return data.kind === kind && Date.now() - data.at < seconds * 1000 ? data : null;
  } catch {
    return null;
  }
}
