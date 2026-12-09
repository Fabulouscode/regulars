import Link from 'next/link';
import QRCode from 'qrcode';
import { Cake, Gift, MessageSquareHeart, RefreshCcw, Smartphone, Star, UserPlus } from 'lucide-react';
import { AutoRefresh } from '@/components/auto-refresh';
import { Card, PageHead, Stat } from '@/components/ui';
import { dateShort, kindLabel, pct, time } from '@/lib/format';
import { db } from '@/server/db';
import { activity, runAutomations, stats } from '@/server/loyalty';
import { origin } from '@/server/origin';
import { getSetting, now } from '@/server/settings';

const count = (q: string) => (db.prepare(q).get(now()) as { n: number }).n;

export default async function Overview() {
  runAutomations();
  const s = stats();
  const feed = activity(10);
  const r = getSetting('restaurant');
  const joinUrl = `${await origin()}/join`;
  const qr = await QRCode.toString(joinUrl, { type: 'svg', margin: 0, color: { dark: '#18181b', light: '#ffffff' } });
  const max = Math.max(1, ...s.daily.map((d) => Math.max(d.joined, d.visits)));
  const automations = [
    { icon: Gift, name: 'Welcome offer', when: 'Instantly after they scan', n: count("select count(*) n from messages where kind = 'welcome' and at <= ?") },
    { icon: MessageSquareHeart, name: 'Feedback and Google review', when: '90 minutes after their meal', n: count("select count(*) n from messages where kind = 'feedback' and at <= ?") },
    { icon: RefreshCcw, name: '“We still owe you” reminder', when: 'Day 7, if the offer isn’t used', n: count("select count(*) n from messages where kind = 'reminder' and at <= ?") },
    { icon: Cake, name: 'Birthday treat', when: 'A week before, and on the day', n: count("select count(*) n from messages where kind like 'birthday%' and at <= ?") },
    { icon: UserPlus, name: 'Bring a friend', when: `When they reach ${r.friendAt} points`, n: count("select count(*) n from messages where kind = 'friend_unlock' and at <= ?") },
  ];

  return (
    <>
      <AutoRefresh every={5000} />
      <PageHead title="Overview" subtitle={`How ${r.name} is turning first-time diners into regulars.`} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Customers" value={s.customers} hint={`${s.newWeek} joined this week`} />
        <Stat label="Came back" value={`${pct(s.returning, s.customers)}%`} hint={`${s.returning} returned at least once`} />
        <Stat label="Rewards redeemed" value={s.redeemed} hint={`${s.referrals} joined through a friend`} />
        <Stat label="Average rating" value={s.reviews.avg ? <span className="inline-flex items-center gap-1">{s.reviews.avg.toFixed(1)}<Star className="size-5 fill-ember-500 text-ember-500" /></span> : '—'} hint={`${s.reviews.n} ratings`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-6">
          <Card title="Last 14 days" action={<span className="flex gap-3 text-xs text-zinc-500"><span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-zinc-300" />New customers</span><span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-ember-500" />Return visits</span></span>}>
            <div className="flex h-44 items-end gap-1.5 px-5 pt-6 pb-2">
              {s.daily.map((d) => (
                <div key={d.day} className="flex h-full flex-1 flex-col justify-end" title={`${dateShort(d.day)}: ${d.joined} joined, ${d.visits} visits`}>
                  <div className="flex flex-1 items-end justify-center gap-0.5">
                    <div className="w-1/2 max-w-3 rounded-t bg-zinc-300" style={{ height: `${(d.joined / max) * 100}%` }} />
                    <div className="w-1/2 max-w-3 rounded-t bg-ember-500" style={{ height: `${(d.visits / max) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-between px-5 pb-4 text-[11px] text-zinc-400"><span>{dateShort(s.daily[0].day)}</span><span>Today</span></div>
          </Card>

          <Card title="Automations running" action={<span className="text-xs text-zinc-500">No one has to remember to send these</span>}>
            <ul className="divide-y divide-zinc-100">
              {automations.map(({ icon: Icon, name, when, n }) => (
                <li key={name} className="flex items-center gap-4 px-5 py-3.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-ember-50 text-ember-600"><Icon className="size-4" /></span>
                  <span className="min-w-0 flex-1"><b className="block text-sm font-medium">{name}</b><span className="text-xs text-zinc-500">{when}</span></span>
                  <span className="text-right text-sm tabular-nums"><b className="font-semibold">{n}</b><span className="block text-xs text-zinc-500">sent</span></span>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Try it now">
            <div className="p-5 text-center">
              <div className="mx-auto w-40" dangerouslySetInnerHTML={{ __html: qr }} />
              <p className="mt-3 text-sm font-medium">Scan with your phone</p>
              <p className="mt-1 text-xs text-zinc-500">Join as a guest and watch the messages arrive.</p>
              <Link href="/join" target="_blank" className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-ember-700"><Smartphone className="size-3.5" />Or open the guest page here</Link>
            </div>
          </Card>
          <Card title="Live activity">
            <ul className="divide-y divide-zinc-100" data-feed>
              {feed.map((m) => (
                <li key={m.id} className="px-5 py-3">
                  <p className="text-sm"><b className="font-medium">{m.name}</b> <span className="text-zinc-500">· {kindLabel(m.kind)}</span></p>
                  <p className="text-xs text-zinc-400">{dateShort(m.at)}, {time(m.at)}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
