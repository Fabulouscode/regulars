import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import webpush from 'web-push';
import { currentDemoId, db, inDemo } from './db';

type Keys = { publicKey: string; privateKey: string };

// Set VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY to keep subscriptions across restarts; otherwise keys are generated once per disk.
function vapid(): Keys {
  const g = globalThis as unknown as { __regularsVapid?: Keys };
  if (g.__regularsVapid) return g.__regularsVapid;
  let keys: Keys;
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    keys = { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
  } else {
    const file = path.join(process.env.DATA_DIR ?? path.join(process.cwd(), '.data'), 'vapid.json');
    if (fs.existsSync(file)) keys = JSON.parse(fs.readFileSync(file, 'utf8'));
    else {
      keys = webpush.generateVAPIDKeys();
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify(keys));
    }
  }
  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? 'mailto:demo@regulars.invalid', keys.publicKey, keys.privateKey);
  return (g.__regularsVapid = keys);
}

export const vapidPublicKey = () => vapid().publicKey;

export type Subscription = { endpoint: string; keys: { p256dh: string; auth: string } };

export function subscribe(customerId: number, sub: Subscription, at: number) {
  db.prepare('insert into push_subscriptions (customer_id, endpoint, keys, created_at) values (?, ?, ?, ?) on conflict(endpoint) do update set customer_id = excluded.customer_id, keys = excluded.keys')
    .run(customerId, sub.endpoint, JSON.stringify(sub.keys), at);
}

export const hasPush = (customerId: number) => !!db.prepare('select 1 from push_subscriptions where customer_id = ?').get(customerId);

export function notify(customerId: number, payload: { title: string; body: string; url: string; icon: string }) {
  const subs = db.prepare('select id, endpoint, keys from push_subscriptions where customer_id = ?').all(customerId) as { id: number; endpoint: string; keys: string }[];
  if (!subs.length) return;
  vapid();
  const demo = currentDemoId();
  for (const s of subs) {
    webpush.sendNotification({ endpoint: s.endpoint, keys: JSON.parse(s.keys) }, JSON.stringify(payload), { TTL: 86400 })
      .catch((e: { statusCode?: number }) => {
        if (e.statusCode === 404 || e.statusCode === 410) inDemo(demo, () => db.prepare('delete from push_subscriptions where id = ?').run(s.id));
      });
  }
}
