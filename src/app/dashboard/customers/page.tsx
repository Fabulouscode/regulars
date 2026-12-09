import Link from 'next/link';
import { Star } from 'lucide-react';
import { Card, PageHead, Pill, input } from '@/components/ui';
import { dateShort } from '@/lib/format';
import { customerList } from '@/server/loyalty';
import { dashboardDemo } from '@/server/context';

export const metadata = { title: 'Customers' };
const th = 'px-5 py-2.5 text-left text-xs font-medium text-zinc-500';
const td = 'px-5 py-3';

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const d = await dashboardDemo();
  const { q = '' } = await searchParams;
  const rows = d.run(() => customerList(q));
  return (
    <>
      <PageHead title="Customers" subtitle={`${rows.length} people who scanned the table QR code.`}>
        <form><input name="q" defaultValue={q} placeholder="Search name, email or phone" className={`${input} w-64`} /></form>
      </PageHead>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-zinc-100"><tr><th className={th}>Customer</th><th className={th}>Joined</th><th className={`${th} text-right`}>Visits</th><th className={`${th} text-right`}>Points</th><th className={th}>Rating</th><th className={th}>Offers</th><th className={th}>Open rewards</th></tr></thead>
            <tbody className="divide-y divide-zinc-100">
              {rows.map((c) => (
                <tr key={c.id} className="hover:bg-zinc-50/60">
                  <td className={td}><Link href={`/dashboard/customers/${c.id}`} className="font-medium hover:text-ember-700">{c.name}</Link><p className="text-xs text-zinc-500">{c.phone}</p></td>
                  <td className={`${td} text-zinc-500`}>{dateShort(c.joined_at)}</td>
                  <td className={`${td} text-right tabular-nums`}>{c.visits}</td>
                  <td className={`${td} text-right tabular-nums`}>{c.points}</td>
                  <td className={td}>{c.rating ? <span className="inline-flex items-center gap-1 tabular-nums">{c.rating}<Star className="size-3.5 fill-ember-500 text-ember-500" /></span> : <span className="text-zinc-300">—</span>}</td>
                  <td className={td}>{c.consent ? <Pill tone="green">Subscribed</Pill> : <Pill>No offers</Pill>}</td>
                  <td className={`${td} tabular-nums`}>{c.open_rewards || <span className="text-zinc-300">0</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
