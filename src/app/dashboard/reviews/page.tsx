import { Star } from 'lucide-react';
import { Card, PageHead, Pill, Stat } from '@/components/ui';
import { dateShort, pct } from '@/lib/format';
import { reviews, stats } from '@/server/loyalty';
import { dashboardDemo } from '@/server/context';

export const metadata = { title: 'Feedback' };

export default async function Reviews() {
  const d = await dashboardDemo();
  const { list, s } = d.run(() => ({ list: reviews(), s: stats() }));
  const happy = list.filter((r) => r.rating >= 4).length;
  return (
    <>
      <PageHead title="Feedback" subtitle="Happy guests (4–5 stars) are sent to Google to leave a review. Unhappy guests tell you privately, so you can fix it." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <Stat label="Average rating" value={s.reviews.avg ? s.reviews.avg.toFixed(1) : '—'} hint={`${s.reviews.n} ratings`} />
        <Stat label="Sent to Google" value={`${pct(happy, list.length)}%`} hint="Rated 4 or 5 stars" />
        <Stat label="Handled privately" value={list.length - happy} hint="Rated 1 to 3 stars" />
      </div>
      <Card title="Latest" className="mt-6">
        <ul className="divide-y divide-zinc-100">
          {list.map((r) => (
            <li key={r.id} className="flex items-start gap-4 px-5 py-3.5">
              <span className="flex shrink-0 gap-0.5 pt-0.5">{[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`size-3.5 ${n <= r.rating ? 'fill-ember-500 text-ember-500' : 'text-zinc-200'}`} />)}</span>
              <span className="min-w-0 flex-1 text-sm"><b className="font-medium">{r.name}</b>{r.comment && <span className="mt-0.5 block text-zinc-600">“{r.comment}”</span>}</span>
              <span className="shrink-0 text-right text-xs text-zinc-500">{dateShort(r.at)}<span className="mt-1 block">{r.rating >= 4 ? <Pill tone="green">Google review</Pill> : <Pill tone="amber">Private</Pill>}</span></span>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
