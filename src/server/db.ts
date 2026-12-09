import 'server-only';
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

const file = process.env.DB_FILE ?? path.join(process.cwd(), '.data', 'regulars.db');
fs.mkdirSync(path.dirname(file), { recursive: true });

const g = globalThis as unknown as { __regularsDb?: Database.Database };

function open() {
  if (g.__regularsDb) return g.__regularsDb;
  const d = new Database(file);
  d.pragma('busy_timeout = 5000');
  d.pragma('journal_mode = WAL');
  d.pragma('foreign_keys = ON');
  migrate(d);
  return (g.__regularsDb = d);
}

// Opened on first use, so build workers that only import this module never touch the file.
export const db = new Proxy({} as Database.Database, {
  get(_, key) {
    const d = open();
    const v = Reflect.get(d, key);
    return typeof v === 'function' ? v.bind(d) : v;
  },
});

const migrate = (d: Database.Database) => d.exec(`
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
`);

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
  link_label: string | null; at: number; campaign_id: number | null; read: number;
};
export type Campaign = { id: number; name: string; body: string; offer: string; starts_at: number; ends_at: number; sent_at: number; audience: number };
