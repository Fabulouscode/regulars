import 'server-only';
import { randomBytes } from 'node:crypto';
import { currentDemoId, db, type Campaign, type Customer, type Message, type Reward } from './db';
import { DAY, HOUR, getSetting, now, setSetting } from './settings';
import { notify } from './push';

export class LoyaltyError extends Error {}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const pick = (n: number) => Array.from(randomBytes(n), (b) => ALPHABET[b % ALPHABET.length]).join('');
const code = (prefix: string) => `${prefix}-${pick(4)}`;
const first = (name: string) => name.trim().split(/\s+/)[0];

function send(customerId: number, kind: string, body: string, at = now(), extra: { link?: string; label?: string; campaignId?: number; channel?: string } = {}) {
  db.prepare('insert into messages (customer_id, kind, channel, body, link, link_label, at, campaign_id) values (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(customerId, kind, extra.channel ?? 'sms', body, extra.link ?? null, extra.label ?? null, at, extra.campaignId ?? null);
  if (at > now() + 60_000) return;
  const c = db.prepare('select token, demo from customers where id = ?').get(customerId) as { token: string; demo: number };
  if (c.demo) return;
  const r = getSetting('restaurant');
  const url = extra.link?.startsWith('/me/') ? extra.link : `/me/${c.token}`;
  notify(customerId, { title: r.name, body, url, icon: `/app-icon/192?l=${encodeURIComponent(r.name[0])}` });
}

function reward(customerId: number, kind: string, prefix: string, title: string, expiresAt: number, campaignId: number | null = null, plannedAt: number | null = null) {
  const c = code(prefix);
  db.prepare('insert into rewards (customer_id, code, kind, title, expires_at, campaign_id, planned_at) values (?, ?, ?, ?, ?, ?, ?)')
    .run(customerId, c, kind, title, expiresAt, campaignId, plannedAt);
  return c;
}

const sentKind = (customerId: number, kind: string) => !!db.prepare('select 1 from messages where customer_id = ? and kind = ?').get(customerId, kind);
const day = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

export type JoinInput = { name: string; email: string; phone: string; birthday: string; consent: boolean; ref?: string };

export function join(input: JoinInput, at = now(), demo = false) {
  const r = getSetting('restaurant');
  const email = input.email.trim().toLowerCase();
  const existing = db.prepare('select token from customers where email = ? or phone = ?').get(email, input.phone.trim()) as { token: string } | undefined;
  if (existing && !demo) return existing.token;
  const referrer = input.ref ? db.prepare('select * from customers where referral_code = ?').get(input.ref.toUpperCase()) as Customer | undefined : undefined;
  const token = `${currentDemoId()}-${randomBytes(9).toString('base64url')}`;
  const info = db.prepare('insert into customers (name, email, phone, birthday, consent, token, referral_code, referred_by, joined_at, demo) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(input.name.trim(), email, input.phone.trim(), input.birthday, input.consent ? 1 : 0, token, pick(6), referrer?.id ?? null, at, demo ? 1 : 0);
  const id = Number(info.lastInsertRowid);
  const expires = at + r.welcomeDays * DAY;
  const c = reward(id, 'welcome', 'APP', `${cap(r.welcomeOffer)} on your next visit`, expires);
  send(id, 'welcome', `Welcome to ${r.name}, ${first(input.name)}! 🎉 Here's ${r.welcomeOffer} on your next visit. Show code ${c} to your server. Valid until ${day(expires)}.`, at);
  if (referrer) {
    const fc = reward(id, 'friend', 'FRD', `${cap(r.friendOffer)} on your first visit`, at + 30 * DAY);
    send(id, 'friend_welcome', `${first(referrer.name)} invited you! Enjoy ${r.friendOffer} on your first visit. Your code: ${fc}.`, at);
    send(referrer.id, 'friend_joined', `${first(input.name)} joined ${r.name} with your invite! 🙌 When they come in for their first visit, you get ${r.friendOffer}.`, at);
  }
  return token;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// The inviting guest is rewarded only when their friend actually comes in, not when the friend signs up.
function rewardReferrer(friend: Customer, at: number) {
  const kind = `friend_visited_${friend.id}`;
  if (sentKind(friend.referred_by!, kind)) return;
  const r = getSetting('restaurant');
  const code = reward(friend.referred_by!, 'friend', 'FRD', `${cap(r.friendOffer)}, thanks to ${first(friend.name)}`, at + 30 * DAY);
  send(friend.referred_by!, kind, `${first(friend.name)} just made their first visit, thanks to you! 🎁 Here's ${r.friendOffer} on your next meal. Code: ${code}.`, at);
}

export function redeem(rawCode: string, at = now()) {
  const r = getSetting('restaurant');
  const row = db.prepare('select rewards.*, customers.name from rewards join customers on customers.id = rewards.customer_id where code = ?').get(rawCode.trim().toUpperCase()) as (Reward & { name: string }) | undefined;
  if (!row) throw new LoyaltyError('No reward has that code. Check it and try again.');
  if (row.redeemed_at) throw new LoyaltyError(`This code was already used on ${day(row.redeemed_at)}.`);
  if (row.expires_at < at) throw new LoyaltyError(`This code expired on ${day(row.expires_at)}.`);
  db.prepare('update rewards set redeemed_at = ? where id = ?').run(at, row.id);
  db.prepare('update customers set visits = visits + 1, points = points + ? where id = ?').run(r.pointsPerVisit, row.customer_id);
  const c = db.prepare('select * from customers where id = ?').get(row.customer_id) as Customer;
  if (!c.demo || row.kind !== 'campaign') {
    send(c.id, 'visit', `Thanks for coming back, ${first(c.name)}! You earned ${r.pointsPerVisit} points. You now have ${c.points}.`, at);
  }
  if (c.visits === 1 && c.referred_by) rewardReferrer(c, at);
  return { name: row.name, title: row.title, points: c.points };
}

// Idempotent: run on every page load so jumping the clock shows what would have happened.
export function runAutomations(at = now()) {
  const r = getSetting('restaurant');
  const live = db.prepare('select * from customers where demo = 0').all() as Customer[];
  for (const c of live) {
    if (at - c.joined_at >= 90 * 60_000 && !sentKind(c.id, 'feedback')) {
      send(c.id, 'feedback', `Thanks for dining with us today, ${first(c.name)}. How was everything?`, c.joined_at + 90 * 60_000, { link: `/me/${c.token}/feedback`, label: 'Rate your visit' });
    }
    const welcome = db.prepare("select * from rewards where customer_id = ? and kind = 'welcome'").get(c.id) as Reward | undefined;
    if (welcome && !welcome.redeemed_at && at - c.joined_at >= 7 * DAY && !sentKind(c.id, 'reminder')) {
      send(c.id, 'reminder', `${first(c.name)}, we still owe you ${r.welcomeOffer}! 🍽️ Your code ${welcome.code} is valid until ${day(welcome.expires_at)}.`, c.joined_at + 7 * DAY);
    }
    const bday = nextBirthday(c.birthday, at);
    const year = new Date(bday).getFullYear();
    const until = Math.ceil((bday - startOfDay(at)) / DAY);
    if (until <= 7 && until >= 1 && !sentKind(c.id, `birthday_soon_${year}`)) {
      const bc = reward(c.id, 'birthday', 'BDY', `${cap(r.birthdayOffer)} for your birthday`, bday + 7 * DAY);
      send(c.id, `birthday_soon_${year}`, `Your birthday is coming up, ${first(c.name)}! 🎂 Celebrate with us and enjoy ${r.birthdayOffer} on us. Code: ${bc}.`, at);
    }
    if (until === 0 && !sentKind(c.id, `birthday_${year}`)) {
      send(c.id, `birthday_${year}`, `Happy birthday, ${first(c.name)}! 🥳 Your ${r.birthdayOffer} is waiting for you today.`, at);
    }
  }
  const due = db.prepare('select * from rewards where planned_at is not null and planned_at <= ? and redeemed_at is null').all(at) as Reward[];
  for (const w of due) {
    db.prepare('update rewards set planned_at = null where id = ?').run(w.id);
    if (w.expires_at >= w.planned_at!) redeem(w.code, w.planned_at!);
  }
}

function startOfDay(ms: number) { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); }
export function nextBirthday(birthday: string, at: number) {
  const [, m, d] = birthday.split('-').map(Number);
  const today = startOfDay(at);
  let b = new Date(new Date(at).getFullYear(), m - 1, d).getTime();
  if (b < today) b = new Date(new Date(at).getFullYear() + 1, m - 1, d).getTime();
  return b;
}

export function leaveFeedback(token: string, rating: number, comment: string) {
  const c = customerByToken(token);
  if (!c) throw new LoyaltyError('We couldn’t find your account.');
  if (!(rating >= 1 && rating <= 5)) throw new LoyaltyError('Choose a rating from 1 to 5 stars.');
  db.prepare('insert into feedback (customer_id, rating, comment, at) values (?, ?, ?, ?)').run(c.id, rating, comment.trim() || null, now());
  db.prepare('update customers set rating = ? where id = ?').run(rating, c.id);
  return { review: rating >= 4, url: getSetting('restaurant').reviewUrl };
}

export function sendCampaign(input: { name: string; body: string; offer: string; startHour: number; endHour: number }) {
  const at = now();
  const base = startOfDay(at);
  let starts = base + input.startHour * HOUR, ends = base + input.endHour * HOUR;
  if (ends <= at) { starts += DAY; ends += DAY; }
  const audience = db.prepare('select * from customers where consent = 1').all() as Customer[];
  if (!audience.length) throw new LoyaltyError('No customers have agreed to receive offers yet.');
  const info = db.prepare('insert into campaigns (name, body, offer, starts_at, ends_at, sent_at, audience) values (?, ?, ?, ?, ?, ?, ?)')
    .run(input.name, input.body, input.offer, starts, ends, at, audience.length);
  const id = Number(info.lastInsertRowid);
  db.transaction(() => {
    for (const c of audience) {
      const planned = c.demo && Math.random() < 0.38 ? starts + Math.random() * (ends - starts) : null;
      const rc = reward(c.id, 'campaign', 'OFR', input.offer, ends, id, planned);
      send(c.id, 'campaign', `${input.body.replaceAll('{name}', first(c.name))} Code: ${rc}`, at, { campaignId: id });
    }
  })();
  return { id, audience: audience.length, starts, ends };
}

export const customerByToken = (token: string) => db.prepare('select * from customers where token = ?').get(token) as Customer | undefined;

export function inbox(token: string) {
  const c = customerByToken(token);
  if (!c) return null;
  const at = now();
  const messages = db.prepare('select * from messages where customer_id = ? and at <= ? order by at, id').all(c.id, at) as Message[];
  const rewards = db.prepare('select * from rewards where customer_id = ? order by redeemed_at is not null, expires_at').all(c.id) as Reward[];
  return { customer: c, messages, rewards, now: at };
}

export function stats() {
  const at = now();
  const one = <T,>(q: string, ...a: unknown[]) => db.prepare(q).get(...a) as T;
  const customers = one<{ n: number }>('select count(*) n from customers').n;
  const returning = one<{ n: number }>('select count(*) n from customers where visits > 0').n;
  const newWeek = one<{ n: number }>('select count(*) n from customers where joined_at > ?', at - 7 * DAY).n;
  const redeemed = one<{ n: number }>('select count(*) n from rewards where redeemed_at is not null').n;
  const messages = one<{ n: number }>('select count(*) n from messages where at <= ?', at).n;
  const consent = one<{ n: number }>('select count(*) n from customers where consent = 1').n;
  const reviews = one<{ n: number; avg: number | null }>('select count(*) n, avg(rating) avg from feedback');
  const referrals = one<{ n: number }>('select count(*) n from customers where referred_by is not null').n;
  const byKind = db.prepare("select kind, count(*) n from rewards where redeemed_at is not null group by kind").all() as { kind: string; n: number }[];
  const daily = Array.from({ length: 14 }, (_, i) => {
    const s = startOfDay(at) - (13 - i) * DAY;
    return {
      day: s,
      joined: one<{ n: number }>('select count(*) n from customers where joined_at >= ? and joined_at < ?', s, s + DAY).n,
      visits: one<{ n: number }>('select count(*) n from rewards where redeemed_at >= ? and redeemed_at < ?', s, s + DAY).n,
    };
  });
  return { customers, returning, newWeek, redeemed, messages, consent, reviews, referrals, byKind, daily };
}

export function activity(limit = 12) {
  return db.prepare(`select messages.*, customers.name, customers.demo from messages join customers on customers.id = messages.customer_id
    where messages.at <= ? and messages.kind not in ('campaign') order by messages.at desc, messages.id desc limit ?`).all(now(), limit) as (Message & { name: string; demo: number })[];
}

export function customerList(q = '') {
  const like = `%${q.trim().toLowerCase()}%`;
  return db.prepare(`select c.*, (select count(*) from rewards r where r.customer_id = c.id and r.redeemed_at is null and r.expires_at >= ?) open_rewards
    from customers c where lower(c.name) like ? or lower(c.email) like ? or c.phone like ? order by c.joined_at desc`).all(now(), like, like, like) as (Customer & { open_rewards: number })[];
}

export function customerDetail(id: number) {
  const c = db.prepare('select * from customers where id = ?').get(id) as Customer | undefined;
  if (!c) return null;
  const at = now();
  return {
    customer: c,
    rewards: db.prepare('select * from rewards where customer_id = ? order by id desc').all(id) as Reward[],
    messages: db.prepare('select * from messages where customer_id = ? and at <= ? order by at desc, id desc').all(id, at) as Message[],
    referrer: c.referred_by ? db.prepare('select id, name from customers where id = ?').get(c.referred_by) as { id: number; name: string } : null,
    invited: db.prepare('select id, name, joined_at from customers where referred_by = ?').all(id) as { id: number; name: string; joined_at: number }[],
  };
}

export function campaignList() {
  return db.prepare(`select campaigns.*, (select count(*) from rewards r where r.campaign_id = campaigns.id and r.redeemed_at is not null and r.redeemed_at <= ?) redeemed
    from campaigns order by sent_at desc`).all(now()) as (Campaign & { redeemed: number })[];
}

export function reviews() {
  return db.prepare('select feedback.*, customers.name from feedback join customers on customers.id = feedback.customer_id order by at desc limit 20').all() as { id: number; rating: number; comment: string | null; at: number; name: string }[];
}

const NAMES = ['Ada Okafor', 'Tunde Bello', 'Ngozi Eze', 'Terver Iorliam', 'Halima Musa', 'Chidi Nwosu', 'Funke Adeyemi', 'Aondona Tyav', 'Blessing Ochai', 'Ibrahim Sani', 'Mfon Udoh', 'Kemi Alade', 'Sesugh Akaa', 'Zainab Yusuf', 'Emeka Obi', 'Doose Agber', 'Amaka Nnadi', 'Yemi Coker', 'Ene Ogbu', 'Femi Lawal', 'Nneka Ibe', 'Bashir Danjuma', 'Mimi Ajayi', 'Uche Okoro', 'Dooshima Gbor', 'Seun Bakare', 'Rukayat Bello', 'Obinna Kalu', 'Joy Agada', 'Musa Ibrahim', 'Tolu Ojo', 'Ifeoma Chukwu', 'Kelechi Ani', 'Hauwa Garba', 'Bola Ige', 'Chioma Uche'];

export function seed() {
  db.exec('delete from feedback; delete from messages; delete from rewards; delete from campaigns; delete from customers;');
  setSetting('clock', { offset: 0 });
  const at = Date.now();
  NAMES.forEach((name, i) => {
    const joined = at - (1 + Math.floor((i / NAMES.length) * 26) + Math.random()) * DAY;
    const soon = [5, 12, 20].includes(i) ? new Date(at + (2 + (i % 3)) * DAY) : null;
    const m = soon ? soon.getMonth() + 1 : 1 + (i * 5) % 12, d = soon ? soon.getDate() : 1 + (i * 7) % 28;
    const birthday = `1990-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    join({ name, email: `${name.toLowerCase().replace(/\s+/g, '.')}@example.com`, phone: `+23480${String(30000000 + i * 7919).slice(0, 8)}`, birthday, consent: i % 6 !== 0 }, joined, true);
    const c = db.prepare('select * from customers order by id desc limit 1').get() as Customer;
    send(c.id, 'feedback', 'How was everything?', joined + 90 * 60_000);
    const welcome = db.prepare("select * from rewards where customer_id = ? and kind = 'welcome'").get(c.id) as Reward;
    const back = joined + (2 + Math.random() * 11) * DAY;
    const returned = Math.random() < 0.7 && back < at;
    if (joined + 7 * DAY < at && (!returned || back > joined + 7 * DAY)) send(c.id, 'reminder', 'We still owe you a free appetizer!', joined + 7 * DAY);
    if (returned) redeem(welcome.code, back);
    const bday = new Date(new Date(at).getFullYear(), m - 1, d).getTime();
    if (soon) send(c.id, `birthday_soon_${new Date(bday).getFullYear()}`, 'Your birthday is coming up!', Math.max(joined + HOUR, bday - 7 * DAY));
    if (Math.random() < 0.55) {
      const rating = Math.random() < 0.82 ? 4 + Math.round(Math.random()) : 2 + Math.round(Math.random());
      db.prepare('insert into feedback (customer_id, rating, comment, at) values (?, ?, ?, ?)').run(c.id, rating, null, joined + 2 * HOUR);
      db.prepare('update customers set rating = ? where id = ?').run(rating, c.id);
    }
  });
  const ids = (db.prepare('select id from customers').all() as { id: number }[]).map((r) => r.id);
  for (const id of ids.slice(0, 5)) {
    const friend = ids[ids.length - 1 - ids.indexOf(id)];
    if (friend === id) continue;
    db.prepare('update customers set referred_by = ? where id = ? and referred_by is null').run(id, friend);
    const f = db.prepare('select * from customers where id = ?').get(friend) as Customer;
    if (f.visits > 0 && f.referred_by === id) rewardReferrer(f, Math.min(f.joined_at + 5 * DAY, at - HOUR));
  }
  const chats: [number, string, number, string?][] = [
    [ids[3], 'Can I book a table for 6 this Saturday evening?', 40 * 60_000],
    [ids[9], 'Do you do small chops for birthdays? About 30 guests.', 3 * HOUR],
    [ids[1], 'The suya was amazing last night, thank you!', 26 * HOUR, 'Thank you so much! We’ve passed it on to the grill team. See you soon 🙏'],
    [ids[14], 'STOP', 3 * DAY],
  ];
  for (const [id, body, ago, answer] of chats) {
    received(id, body, at - ago);
    if (STOP.test(body)) {
      db.prepare('update customers set consent = 0 where id = ?').run(id);
      db.prepare("update messages set read = 1 where customer_id = ? and direction = 'in'").run(id);
      send(id, 'stop_ack', 'You won’t receive offers any more.', at - ago);
    }
    if (answer) {
      db.prepare("update messages set read = 1 where customer_id = ? and direction = 'in'").run(id);
      send(id, 'staff_reply', answer, at - ago + 20 * 60_000);
    }
  }
}

export function ensureSeeded() {
  const { n } = db.prepare('select count(*) n from customers').get() as { n: number };
  if (!n) seed();
}

// ---------- two-way messages ----------
const STOP = /^\s*(stop|unsubscribe|stop offers)\s*[.!]?\s*$/i;
const START = /^\s*(start|subscribe|start offers)\s*[.!]?\s*$/i;

function received(customerId: number, body: string, at: number) {
  db.prepare("insert into messages (customer_id, kind, channel, body, at, direction, read) values (?, 'reply', 'sms', ?, ?, 'in', 0)").run(customerId, body, at);
}

export function guestReply(token: string, raw: string, at = now()) {
  const c = customerByToken(token);
  if (!c) throw new LoyaltyError('We couldn’t find your account.');
  const body = raw.trim().replace(/\s+/g, ' ').slice(0, 500);
  if (!body) throw new LoyaltyError('Write a message first.');
  const { n } = db.prepare("select count(*) n from messages where customer_id = ? and direction = 'in' and at > ?").get(c.id, at - 10 * 60_000) as { n: number };
  if (n >= 20) throw new LoyaltyError('You’ve sent a lot of messages. Please wait a few minutes.');
  received(c.id, body, at);
  const r = getSetting('restaurant');
  if (STOP.test(body)) {
    db.prepare('update customers set consent = 0 where id = ?').run(c.id);
    db.prepare("update messages set read = 1 where customer_id = ? and direction = 'in'").run(c.id);
    send(c.id, 'stop_ack', `You won’t receive offers from ${r.name} any more. Your rewards still work. Reply START to get offers again.`, at);
  } else if (START.test(body)) {
    db.prepare('update customers set consent = 1 where id = ?').run(c.id);
    db.prepare("update messages set read = 1 where customer_id = ? and direction = 'in'").run(c.id);
    send(c.id, 'start_ack', `Welcome back! You’ll get offers from ${r.name} again. Reply STOP at any time.`, at);
  }
}

export function staffReply(customerId: number, raw: string, at = now()) {
  const body = raw.trim().slice(0, 500);
  if (!body) throw new LoyaltyError('Write a reply first.');
  const c = db.prepare('select id from customers where id = ?').get(customerId);
  if (!c) throw new LoyaltyError('Customer not found.');
  db.prepare("update messages set read = 1 where customer_id = ? and direction = 'in'").run(customerId);
  send(customerId, 'staff_reply', body, at);
}

export function conversations() {
  return db.prepare(`select c.id, c.name, c.consent, c.demo,
      (select body from messages m where m.customer_id = c.id and m.at <= ? order by m.at desc, m.id desc limit 1) last_body,
      (select direction from messages m where m.customer_id = c.id and m.at <= ? order by m.at desc, m.id desc limit 1) last_direction,
      (select max(at) from messages m where m.customer_id = c.id and m.direction = 'in' and m.at <= ?) last_in,
      (select count(*) from messages m where m.customer_id = c.id and m.direction = 'in' and m.read = 0 and m.at <= ?) unread
    from customers c where exists (select 1 from messages m where m.customer_id = c.id and m.direction = 'in' and m.at <= ?)
    order by unread > 0 desc, last_in desc`).all(now(), now(), now(), now(), now()) as { id: number; name: string; consent: number; demo: number; last_body: string; last_direction: string; last_in: number; unread: number }[];
}

export function conversation(customerId: number) {
  const c = db.prepare('select * from customers where id = ?').get(customerId) as Customer | undefined;
  if (!c) return null;
  db.prepare("update messages set read = 1 where customer_id = ? and direction = 'in' and at <= ?").run(customerId, now());
  const messages = db.prepare('select * from messages where customer_id = ? and at <= ? order by at, id').all(customerId, now()) as Message[];
  return { customer: c, messages };
}

export const unreadCount = () => (db.prepare("select count(*) n from messages where direction = 'in' and read = 0 and at <= ?").get(now()) as { n: number }).n;
