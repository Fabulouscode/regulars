import { z } from 'zod';
import { demoFromToken } from '@/server/context';
import { customerByToken } from '@/server/loyalty';
import { subscribe } from '@/server/push';
import { now } from '@/server/settings';

const input = z.object({
  token: z.string().min(10).max(80),
  subscription: z.object({ endpoint: z.string().url().max(1000), keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }) }),
});

export async function POST(req: Request) {
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: 'Invalid subscription' }, { status: 422 });
  const { token, subscription } = parsed.data;
  const d = demoFromToken(token);
  const ok = d?.run(() => {
    const c = customerByToken(token);
    if (!c) return false;
    subscribe(c.id, subscription, now());
    return true;
  });
  return ok ? Response.json({ ok: true }) : Response.json({ error: 'Not found' }, { status: 404 });
}
