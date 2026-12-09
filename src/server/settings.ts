import 'server-only';
import { db } from './db';

export type Restaurant = {
  name: string;
  city: string;
  welcomeOffer: string;
  welcomeDays: number;
  birthdayOffer: string;
  reviewUrl: string;
  pointsPerVisit: number;
  friendAt: number;
  friendOffer: string;
};

const DEFAULTS = {
  restaurant: {
    name: 'Ember & Oak Grill',
    city: 'Makurdi',
    welcomeOffer: 'a free appetizer',
    welcomeDays: 14,
    birthdayOffer: 'a free dessert',
    reviewUrl: 'https://www.google.com/maps',
    pointsPerVisit: 10,
    friendAt: 10,
    friendOffer: '20% off when you dine together',
  } as Restaurant,
  clock: { offset: 0 },
};

export function getSetting<K extends keyof typeof DEFAULTS>(key: K): (typeof DEFAULTS)[K] {
  const row = db.prepare('select value from settings where key = ?').get(key) as { value: string } | undefined;
  return { ...DEFAULTS[key], ...(row ? JSON.parse(row.value) : {}) };
}

export function setSetting<K extends keyof typeof DEFAULTS>(key: K, value: (typeof DEFAULTS)[K]) {
  db.prepare('insert into settings (key, value) values (?, ?) on conflict(key) do update set value = excluded.value').run(key, JSON.stringify(value));
}

// The demo clock lets a presenter jump ahead in time to show automations firing.
export const now = () => Date.now() + getSetting('clock').offset;
export const advance = (ms: number) => setSetting('clock', { offset: getSetting('clock').offset + ms });

export const HOUR = 3600_000;
export const DAY = 24 * HOUR;
