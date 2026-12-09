import { AutoRefresh } from '@/components/auto-refresh';
import { CampaignForm } from '@/components/campaign-form';
import { Card, PageHead } from '@/components/ui';
import { dateTime, pct, time } from '@/lib/format';
import { db } from '@/server/db';
import { campaignList } from '@/server/loyalty';
import { dashboardDemo } from '@/server/context';
import { getSetting, now } from '@/server/settings';

export const metadata = { title: 'Campaigns' };

export default async function Campaigns() {
  const d = await dashboardDemo();
  const { list, audience, total, r, at } = d.run(() => ({
    list: campaignList(),
    audience: (db.prepare('select count(*) n from customers where consent = 1').get() as { n: number }).n,
    total: (db.prepare('select count(*) n from customers').get() as { n: number }).n,
    r: getSetting('restaurant'),
    at: now(),
  }));
  return (
    <>
      <AutoRefresh every={4000} />
      <PageHead title="Campaigns" subtitle={`Fill a slow day with one message. Only the ${audience} of ${total} customers who agreed to receive offers get it.`} />
      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <Card title="New campaign"><div className="p-5"><CampaignForm audience={audience} restaurant={r.name} weekday={new Date(at).toLocaleDateString('en-GB', { weekday: 'long' })} /></div></Card>
        <div className="space-y-4">
          {list.length === 0 && <Card><p className="p-8 text-center text-sm text-zinc-500">No campaigns yet. Send one and watch the visits come in as you move the demo clock forward.</p></Card>}
          {list.map((c) => {
            const live = at >= c.starts_at && at <= c.ends_at;
            return (
              <Card key={c.id}>
                <div className="p-5" data-campaign>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div><p className="font-medium">{c.name}</p><p className="text-xs text-zinc-500">Sent {dateTime(c.sent_at)} · valid {time(c.starts_at)}–{time(c.ends_at)}</p></div>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${live ? 'bg-emerald-50 text-emerald-700' : at < c.starts_at ? 'bg-amber-50 text-amber-700' : 'bg-zinc-100 text-zinc-600'}`}>{live ? 'Live now' : at < c.starts_at ? 'Starts soon' : 'Ended'}</span>
                  </div>
                  <p className="mt-3 rounded-xl bg-zinc-50 px-4 py-3 text-sm text-zinc-700">{c.body.replaceAll('{name}', '[first name]')}</p>
                  <div className="mt-4 grid grid-cols-3 gap-4 text-sm">
                    <div><p className="text-xs text-zinc-500">Sent to</p><p className="text-lg font-semibold tabular-nums">{c.audience}</p></div>
                    <div><p className="text-xs text-zinc-500">Came in</p><p className="text-lg font-semibold tabular-nums" data-redeemed>{c.redeemed}</p></div>
                    <div><p className="text-xs text-zinc-500">Response</p><p className="text-lg font-semibold tabular-nums">{pct(c.redeemed, c.audience)}%</p></div>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-zinc-100"><div className="h-full rounded-full bg-ember-500 transition-all" style={{ width: `${pct(c.redeemed, c.audience)}%` }} /></div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </>
  );
}
