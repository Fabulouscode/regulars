import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export const DEMO_COOKIE = 'regulars_demo';
export const AUTH_COOKIE = 'regulars_auth';
export const COOKIE_OPTS = { httpOnly: true, sameSite: 'lax' as const, secure: process.env.RENDER === 'true' || process.env.SECURE_COOKIES === 'true', path: '/', maxAge: 30 * 86400 };

export const isDemoId = (id: unknown): id is string => typeof id === 'string' && /^[a-z0-9]{10}$/.test(id);
export const newDemoId = () => Array.from(randomBytes(10), (b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');

export const authValue = (password: string) => createHash('sha256').update(`regulars:${password}`).digest('hex');
export function authOk(cookie: string | undefined) {
  const pw = process.env.DEMO_PASSWORD;
  if (!pw) return true;
  if (!cookie) return false;
  const a = Buffer.from(cookie), b = Buffer.from(authValue(pw));
  return a.length === b.length && timingSafeEqual(a, b);
}
