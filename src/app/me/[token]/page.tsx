import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Gift, Star } from 'lucide-react';
import { AutoRefresh } from '@/components/auto-refresh';
import { ShareLink } from '@/components/share-link';
import { InstallPrompt } from '@/components/install-prompt';
import { NotifyButton } from '@/components/notify-button';
import { InviteCard } from '@/components/invite-card';
import { ReplyBox } from '@/components/reply-box';
import { ScrollToEnd } from '@/components/scroll-to-end';
import QRCode from 'qrcode';
import { db } from '@/server/db';
import { vapidPublicKey } from '@/server/push';
import { dateShort, first, time } from '@/lib/format';
import { demoFromToken } from '@/server/context';
import { inbox } from '@/server/loyalty';
import { origin } from '@/server/origin';
import { getSetting } from '@/server/settings';

export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const { token } = await params;
  const r = demoFromToken(token)?.run(() => getSetting('restaurant'));
  const l = encodeURIComponent(r?.name[0] ?? 'R');
  return {
    title: r ? `My rewards · ${r.name}` : 'My rewards',
    robots: { index: false },
    manifest: `/me/${token}/manifest.webmanifest`,
    icons: { apple: `/app-icon/180?l=${l}` },
    appleWebApp: { capable: true, title: r?.name, statusBarStyle: 'black-translucent' },
  };
}

export default async function Me({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ welcome?: string }> }) {
  const { token } = await params;
  const d = demoFromToken(token);
  const data = d?.run(() => {
    const box = inbox(token);
    const refs = box ? db.prepare('select count(*) joined, coalesce(sum(visits > 0), 0) visited from customers where referred_by = ?').get(box.customer.id) as { joined: number; visited: number } : { joined: 0, visited: 0 };
    return { box, r: getSetting('restaurant'), refs };
  });
  if (!data?.box) notFound();
  const { customer: c, messages, rewards, now } = data.box;
  const { r, refs } = data;
  const base = await origin();
  const inviteUrl = `${base}/join?d=${d!.id}&ref=${c.referral_code}`;
  const inviteQr = await QRCode.toString(inviteUrl, { type: 'svg', margin: 0, color: { dark: '#1c1410', light: '#ffffff' } });
  const open = rewards.filter((w) => !w.redeemed_at && w.expires_at >= now);
  const welcome = (await searchParams).welcome === '1';

  return (
    <main className="min-h-dvh bg-zinc-100 sm:grid sm:place-items-center sm:py-10">
      <AutoRefresh every={4000} />
      <div className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col bg-[#f6f1ec] sm:min-h-0 sm:h-[820px] sm:w-[400px] sm:overflow-hidden sm:rounded-[44px] sm:border-[10px] sm:border-zinc-900 sm:shadow-2xl">
        <header className="flex items-center gap-3 bg-[#1c1410] px-5 pt-6 pb-4 text-white">
          <span className="grid size-10 place-items-center rounded-full bg-ember-600 font-serif text-lg">{r.name[0]}</span>
          <div className="min-w-0">
            <p className="truncate font-serif text-lg leading-tight">{r.name}</p>
            <p className="text-xs text-white/60">{c.points} points · {c.visits} visit{c.visits === 1 ? '' : 's'}</p>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto">
          <InstallPrompt name={r.name} />
          <NotifyButton token={token} publicKey={vapidPublicKey()} name={r.name} />
          {open.length > 0 && (
            <section className="px-4 pt-4" aria-label="Your rewards">
              <p className="px-1 text-xs font-semibold tracking-wider text-zinc-500 uppercase">Your rewards · show to your server</p>
              <div className="mt-2 flex snap-x gap-3 overflow-x-auto pb-1">
                {open.map((w) => (
                  <div key={w.id} className="pop-in w-64 shrink-0 snap-start rounded-2xl bg-white p-4 ring-1 ring-zinc-200" data-reward={w.kind}>
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-ember-700"><Gift className="size-3.5" />{w.kind === 'campaign' ? 'Special offer' : w.kind === 'friend' ? 'Bring a friend' : w.kind === 'birthday' ? 'Birthday treat' : 'Welcome reward'}</p>
                    <p className="mt-1 text-sm font-semibold leading-snug">{w.title}</p>
                    <p className="mt-3 rounded-xl bg-zinc-50 py-2 text-center font-mono text-2xl font-semibold tracking-widest" data-code>{w.code}</p>
                    <p className="mt-2 text-center text-[11px] text-zinc-500">Valid until {dateShort(w.expires_at)}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <InviteCard url={inviteUrl} qr={inviteQr} restaurant={r.name} offer={r.friendOffer} joined={refs.joined} visited={refs.visited} />

          <section className="space-y-3 px-4 py-4" aria-label="Messages">
            {welcome && messages.length <= 1 && <p className="text-center text-xs text-zinc-500">You’re in, {first(c.name)}! Your messages from {r.name} appear here.</p>}
            {messages.map((m) => (
              <div key={m.id} className={`pop-in max-w-[88%] rounded-2xl px-4 py-3 text-[15px] leading-snug shadow-sm ${m.direction === 'in' ? 'ml-auto rounded-tr-md bg-ember-600 text-white' : 'rounded-tl-md bg-white'}`} data-message={m.kind}>
                <p>{m.body}</p>
                {m.link && (m.kind === 'friend_unlock'
                  ? <ShareLink url={base + m.link} label={m.link_label ?? 'Share'} />
                  : <Link href={m.link} className="mt-2.5 flex items-center justify-center gap-1.5 rounded-xl bg-ember-600 py-2.5 text-sm font-semibold text-white"><Star className="size-4" />{m.link_label}</Link>)}
                <p className={`mt-1.5 text-right text-[11px] ${m.direction === 'in' ? 'text-white/70' : 'text-zinc-400'}`}>{dateShort(m.at)} · {time(m.at)}</p>
              </div>
            ))}
            <ScrollToEnd count={messages.length} />
          </section>
        </div>
        <ReplyBox token={token} subscribed={!!c.consent} />
      </div>
    </main>
  );
}
