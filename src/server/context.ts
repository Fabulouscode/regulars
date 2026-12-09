import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AUTH_COOKIE, DEMO_COOKIE, authOk } from '@/lib/demo-id';
import { demoExists, inDemo, isDemoId } from './db';
import { ensureSeeded, runAutomations } from './loyalty';

export type Demo = { id: string; run: <T>(fn: () => T) => T };

export function demo(id: string): Demo {
  return { id, run: (fn) => inDemo(id, () => { ensureSeeded(); runAutomations(); return fn(); }) };
}

export async function dashboardDemo() {
  const jar = await cookies();
  if (!authOk(jar.get(AUTH_COOKIE)?.value)) redirect('/login');
  const id = jar.get(DEMO_COOKIE)?.value;
  if (!isDemoId(id)) redirect('/dashboard');
  return demo(id);
}

export const demoFromToken = (token: string) => {
  const id = token.split('-')[0];
  return demoExists(id) ? demo(id) : null;
};
