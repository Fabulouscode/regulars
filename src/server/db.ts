import 'server-only';
import { AsyncLocalStorage } from 'node:async_hooks';
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

// Every demo has its own database file, so presenters never see each other's guests or clock.
const dir = process.env.DATA_DIR ?? path.join(process.cwd(), '.data', 'demos');
const KEEP_DAYS = 3;

type Store = { id: string; db: Database.Database };
const als = new AsyncLocalStorage<Store>();
const g = globalThis as unknown as { __regularsDemos?: Map<string, Database.Database> };
const open_ = (g.__regularsDemos ??= new Map());

import { isDemoId } from '@/lib/demo-id';

export { isDemoId };
const fileOf = (id: string) => path.join(dir, `${id}.db`);
export const demoExists = (id: string) => isDemoId(id) && (open_.has(id) || fs.existsSync(fileOf(id)));

function open(id: string) {
  const cached = open_.get(id);
  if (cached) return cached;
  fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(fileOf(id))) prune();
  const d = new Database(fileOf(id));
  d.pragma('busy_timeout = 5000');
  d.pragma('journal_mode = WAL');
  d.pragma('foreign_keys = ON');
  migrate(d);
  open_.set(id, d);
  return d;
}

function prune() {
  const cutoff = Date.now() - KEEP_DAYS * 864e5;
  const files = new Map<string, string[]>();
  for (const f of fs.readdirSync(dir)) files.set(f.split('.')[0], [...(files.get(f.split('.')[0]) ?? []), path.join(dir, f)]);
  for (const [id, paths] of files) {
    if (Math.max(...paths.map((p) => fs.statSync(p).mtimeMs)) >= cutoff) continue;
    open_.get(id)?.close();
    open_.delete(id);
    for (const p of paths) fs.rmSync(p, { force: true });
  }
}

export function inDemo<T>(id: string, fn: () => T): T {
  if (!isDemoId(id)) throw new Error('Invalid demo id');
  return als.run({ id, db: open(id) }, fn);
}

export const currentDemoId = () => {
  const s = als.getStore();
  if (!s) throw new Error('No demo selected');
  return s.id;
};

export const db = new Proxy({} as Database.Database, {
  get(_, key) {
    const s = als.getStore();
    if (!s) throw new Error('No demo selected');
    const v = Reflect.get(s.db, key);
    return typeof v === 'function' ? v.bind(s.db) : v;
  },
});

function migrate(d: Database.Database) {
  d.exec(`
create table if not exists settings (key text primary key, value text not null);
create table if not exists customers (
  id integer primary key,
  name text not null, email text not null, phone text not null, birthday text not null,
  consent integer not null default 0,
  token text not null unique, referral_code text not null unique, referred_by integer references customers(id),
  points integer not null default 0, visits integer not null default 0,
  joined_at integer not null, demo integer not null default 0, rating integer
);
create table if not exists rewards (
  id integer primary key,
  customer_id integer not null references customers(id) on delete cascade,
  code text not null unique, kind text not null, title text not null,
  expires_at integer not null, redeemed_at integer, campaign_id integer, planned_at integer
);
create table if not exists messages (
  id integer primary key,
  customer_id integer not null references customers(id) on delete cascade,
  kind text not null, channel text not null, body text not null, link text, link_label text,
  at integer not null, campaign_id integer, read integer not null default 0
);
create table if not exists campaigns (
  id integer primary key, name text not null, body text not null, offer text not null,
  starts_at integer not null, ends_at integer not null, sent_at integer not null, audience integer not null
);
create table if not exists feedback (
  id integer primary key, customer_id integer not null references customers(id) on delete cascade,
  rating integer not null, comment text, at integer not null
);
create index if not exists messages_customer on messages(customer_id, at);
create index if not exists rewards_customer on rewards(customer_id);
create table if not exists push_subscriptions (
  id integer primary key, customer_id integer not null references customers(id) on delete cascade,
  endpoint text not null unique, keys text not null, created_at integer not null
);
`);
  const cols = (d.prepare('pragma table_info(messages)').all() as { name: string }[]).map((c) => c.name);
  if (!cols.includes('direction')) d.exec("alter table messages add column direction text not null default 'out'");
}

export type Customer = {
  id: number; name: string; email: string; phone: string; birthday: string; consent: number;
  token: string; referral_code: string; referred_by: number | null; points: number; visits: number;
  joined_at: number; demo: number; rating: number | null;
};
export type Reward = {
  id: number; customer_id: number; code: string; kind: string; title: string;
  expires_at: number; redeemed_at: number | null; campaign_id: number | null; planned_at: number | null;
};
export type Message = {
  id: number; customer_id: number; kind: string; channel: string; body: string; link: string | null;
  link_label: string | null; at: number; campaign_id: number | null; read: number; direction: 'in' | 'out';
};
export type Campaign = { id: number; name: string; body: string; offer: string; starts_at: number; ends_at: number; sent_at: number; audience: number };
