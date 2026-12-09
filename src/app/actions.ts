'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { AUTH_COOKIE, COOKIE_OPTS, authOk, authValue, isDemoId } from '@/lib/demo-id';
import { dashboardDemo, demo, demoFromToken } from '@/server/context';
import { LoyaltyError, guestReply, join, leaveFeedback, redeem, runAutomations, seed, sendCampaign, staffReply } from '@/server/loyalty';
import { DAY, HOUR, advance, getSetting, setSetting } from '@/server/settings';

export type State = { error?: string; ok?: string; values?: Record<string, string>; review?: string } | undefined;

export async function loginAction(_: State, form: FormData): Promise<State> {
  const pw = String(form.get('password') ?? '');
  if (!authOk(authValue(pw))) {
    await new Promise((r) => setTimeout(r, 600));
    return { error: 'That password isn’t right.' };
  }
  (await cookies()).set(AUTH_COOKIE, authValue(pw), COOKIE_OPTS);
  const next = String(form.get('next') ?? '');
  redirect(next.startsWith('/dashboard') ? next : '/dashboard');
}

const joinInput = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(80),
  email: z.string().trim().email('Please enter a valid email address.'),
  phone: z.string().trim().regex(/^\+?[\d\s-]{7,18}$/, 'Please enter a valid phone number.'),
  birthday: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Please enter your birthday.'),
  consent: z.boolean(),
  ref: z.string().max(12).optional(),
});

export async function joinAction(_: State, form: FormData): Promise<State> {
  const d = String(form.get('d') ?? '');
  if (!isDemoId(d)) return { error: 'This link has expired. Please scan the QR code again.' };
  const values = Object.fromEntries(['name', 'email', 'phone', 'birthday', 'ref'].map((k) => [k, String(form.get(k) ?? '')]));
  const parsed = joinInput.safeParse({ ...values, ref: values.ref || undefined, consent: form.get('consent') === 'on' });
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };
  const token = demo(d).run(() => join(parsed.data));
  redirect(`/me/${token}?welcome=1`);
}

export async function redeemAction(_: State, form: FormData): Promise<State> {
  const d = await dashboardDemo();
  try {
    const r = d.run(() => redeem(String(form.get('code') ?? '')));
    revalidatePath('/dashboard', 'layout');
    return { ok: `${r.title} redeemed for ${r.name}. They now have ${r.points} points.` };
  } catch (e) {
    if (e instanceof LoyaltyError) return { error: e.message };
    throw e;
  }
}

export async function feedbackAction(_: State, form: FormData): Promise<State> {
  const token = String(form.get('token'));
  const d = demoFromToken(token);
  if (!d) return { error: 'We couldn’t find your account.' };
  try {
    const r = d.run(() => leaveFeedback(token, Number(form.get('rating')), String(form.get('comment') ?? '')));
    return r.review ? { ok: 'review', review: r.url } : { ok: 'private' };
  } catch (e) {
    if (e instanceof LoyaltyError) return { error: e.message };
    throw e;
  }
}

const campaignInput = z.object({
  name: z.string().trim().min(3, 'Give the campaign a name.').max(60),
  body: z.string().trim().min(10, 'Write the message customers will receive.').max(300),
  offer: z.string().trim().min(3, 'Describe the offer, e.g. “Buy one, get one free wings”.').max(60),
  startHour: z.coerce.number().int().min(0).max(23),
  endHour: z.coerce.number().int().min(1).max(24),
}).refine((v) => v.endHour > v.startHour, { message: 'The offer must end after it starts.' });

export async function campaignAction(_: State, form: FormData): Promise<State> {
  const d = await dashboardDemo();
  const values = Object.fromEntries(['name', 'body', 'offer', 'startHour', 'endHour'].map((k) => [k, String(form.get(k) ?? '')]));
  const parsed = campaignInput.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };
  try {
    const r = d.run(() => sendCampaign(parsed.data));
    revalidatePath('/dashboard', 'layout');
    return { ok: `Sent to ${r.audience} customers who agreed to receive offers.` };
  } catch (e) {
    if (e instanceof LoyaltyError) return { error: e.message, values };
    throw e;
  }
}

const JUMPS: Record<string, number> = { '1h': 2 * HOUR, '1d': DAY, '7d': 7 * DAY };

export async function clockAction(form: FormData) {
  const d = await dashboardDemo();
  const jump = String(form.get('jump'));
  d.run(() => {
    if (jump === 'reset') setSetting('clock', { offset: 0 });
    else if (jump.startsWith('to:')) advance(Math.max(0, Number(jump.slice(3)) - Date.now() - getSetting('clock').offset));
    else advance(JUMPS[jump] ?? 0);
    runAutomations();
  });
  revalidatePath('/', 'layout');
}

export async function resetAction() {
  const d = await dashboardDemo();
  d.run(() => seed());
  revalidatePath('/', 'layout');
  redirect('/dashboard');
}

export async function settingsAction(_: State, form: FormData): Promise<State> {
  const d = await dashboardDemo();
  const name = String(form.get('name') ?? '').trim();
  if (name.length < 2) return { error: 'Enter the restaurant’s name.' };
  d.run(() => {
    const r = getSetting('restaurant');
    setSetting('restaurant', {
      ...r,
      name: name.slice(0, 60),
      city: String(form.get('city') ?? '').trim().slice(0, 40) || r.city,
      welcomeOffer: String(form.get('welcomeOffer') ?? '').trim().slice(0, 60) || r.welcomeOffer,
      birthdayOffer: String(form.get('birthdayOffer') ?? '').trim().slice(0, 60) || r.birthdayOffer,
      friendOffer: String(form.get('friendOffer') ?? '').trim().slice(0, 60) || r.friendOffer,
      reviewUrl: /^https:\/\//.test(String(form.get('reviewUrl') ?? '')) ? String(form.get('reviewUrl')).trim() : r.reviewUrl,
    });
  });
  revalidatePath('/', 'layout');
  return { ok: 'Saved.' };
}

export async function guestReplyAction(_: State, form: FormData): Promise<State> {
  const token = String(form.get('token') ?? '');
  const d = demoFromToken(token);
  if (!d) return { error: 'We couldn’t find your account.' };
  try {
    d.run(() => guestReply(token, String(form.get('body') ?? '')));
  } catch (e) {
    if (e instanceof LoyaltyError) return { error: e.message, values: { body: String(form.get('body') ?? '') } };
    throw e;
  }
  revalidatePath(`/me/${token}`);
  return { ok: String(Date.now()) };
}

export async function staffReplyAction(_: State, form: FormData): Promise<State> {
  const d = await dashboardDemo();
  try {
    d.run(() => staffReply(Number(form.get('customer')), String(form.get('body') ?? '')));
  } catch (e) {
    if (e instanceof LoyaltyError) return { error: e.message, values: { body: String(form.get('body') ?? '') } };
    throw e;
  }
  revalidatePath('/dashboard', 'layout');
  return { ok: String(Date.now()) };
}
