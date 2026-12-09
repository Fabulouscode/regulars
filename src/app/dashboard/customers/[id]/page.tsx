import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { Card, PageHead, Pill, Stat } from '@/components/ui';
import { dateShort, dateTime, kindLabel } from '@/lib/format';
import { customerDetail } from '@/server/loyalty';
import { hasPush } from '@/server/push';
import { dashboardDemo } from '@/server/context';
import { now } from '@/server/settings';

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const demo = await dashboardDemo();
  const id = Number((await params).id);
  const { d, at, push } = demo.run(() => ({ d: customerDetail(id), at: now(), push: hasPush(id) }));
  if (!d) notFound();
  const { customer: c } = d;
  return (
    <>
      <Link href="/dashboard/customers" className="mb-4 inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft className="size-4" />Customers</Link>
      <PageHead title={c.name} subtitle={`${c.email} · ${c.phone} · birthday ${new Date(c.birthday).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}`}>
        {push && <Pill tone="green">Push notifications on</Pill>}
        {!c.demo && <Link href={`/me/${c.token}`} target="_blank" className="inline-flex items-center gap-1.5 text-sm font-medium text-ember-700">Open their phone view <ExternalLink className="size-4" /></Link>}
      </PageHead>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Joined" value={dateShort(c.joined_at)} />
        <Stat label="Visits" value={c.visits} />
        <Stat label="Points" value={c.points} />
        <Stat label="Referred" value={d.invited.length} hint={d.referrer ? `Invited by ${d.referrer.name}` : undefined} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Rewards">
          <ul className="divide-y divide-zinc-100">
            {d.rewards.map((w) => (
              <li key={w.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                <span className="min-w-0 flex-1"><b className="block font-medium">{w.title}</b><span className="font-mono text-xs text-zinc-500">{w.code}</span></span>
                {w.redeemed_at && w.redeemed_at <= at ? <Pill tone="green">Used {dateShort(w.redeemed_at)}</Pill> : w.expires_at < at ? <Pill>Expired</Pill> : <Pill tone="amber">Until {dateShort(w.expires_at)}</Pill>}
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Messages sent">
          <ul className="divide-y divide-zinc-100">
            {d.messages.map((m) => (
              <li key={m.id} className="px-5 py-3">
                <p className="text-xs text-zinc-500">{kindLabel(m.kind)} · {dateTime(m.at)}</p>
                <p className="mt-0.5 text-sm">{m.body}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
