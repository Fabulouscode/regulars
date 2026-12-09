import Link from 'next/link';
import { MessageSquare } from 'lucide-react';
import { AutoRefresh } from '@/components/auto-refresh';
import { StaffReply } from '@/components/staff-reply';
import { Card, PageHead, Pill } from '@/components/ui';
import { dateShort, kindLabel, time } from '@/lib/format';
import { dashboardDemo } from '@/server/context';
import { conversation, conversations } from '@/server/loyalty';

export const metadata = { title: 'Inbox' };

export default async function InboxPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const d = await dashboardDemo();
  const { c } = await searchParams;
  const { list, open } = d.run(() => {
    const list = conversations();
    const id = Number(c) || list[0]?.id;
    return { list, open: id ? conversation(id) : null };
  });

  return (
    <>
      <AutoRefresh every={4000} />
      <PageHead title="Inbox" subtitle="Guests can reply to any message. Answer bookings and questions here; STOP and START are handled automatically." />
      {list.length === 0 ? (
        <Card><p className="p-10 text-center text-sm text-zinc-500">No replies yet. When a guest replies to a message, it appears here.</p></Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
          <Card>
            <ul className="divide-y divide-zinc-100" data-conversations>
              {list.map((x) => (
                <li key={x.id}>
                  <Link href={`/dashboard/inbox?c=${x.id}`} className={`block px-4 py-3 hover:bg-zinc-50 ${open?.customer.id === x.id ? 'bg-zinc-50' : ''}`}>
                    <p className="flex items-center gap-2 text-sm"><b className={x.unread ? 'font-semibold' : 'font-medium'}>{x.name}</b>{x.unread > 0 && <span className="rounded-full bg-ember-600 px-1.5 text-[11px] font-semibold text-white">{x.unread}</span>}<span className="ml-auto text-[11px] text-zinc-400">{dateShort(x.last_in)}</span></p>
                    <p className={`mt-0.5 truncate text-xs ${x.unread ? 'text-zinc-700' : 'text-zinc-500'}`}>{x.last_direction === 'out' ? 'You: ' : ''}{x.last_body}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
          {open && (
            <Card className="flex min-h-[520px] flex-col">
              <div className="flex items-center gap-3 border-b border-zinc-100 px-5 py-3.5">
                <MessageSquare className="size-4 text-ember-600" />
                <Link href={`/dashboard/customers/${open.customer.id}`} className="text-sm font-semibold hover:text-ember-700">{open.customer.name}</Link>
                <span className="text-xs text-zinc-500">{open.customer.phone}</span>
                <span className="ml-auto">{open.customer.consent ? <Pill tone="green">Gets offers</Pill> : <Pill>Unsubscribed</Pill>}</span>
              </div>
              <div className="max-h-[520px] flex-1 space-y-2.5 overflow-y-auto bg-zinc-50/60 p-5" data-thread>
                {open.messages.map((m) => (
                  <div key={m.id} className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm ${m.direction === 'in' ? 'bg-white ring-1 ring-zinc-200' : 'ml-auto bg-ember-50 text-zinc-800'}`} data-direction={m.direction}>
                    {m.direction === 'out' && m.kind !== 'staff_reply' && <p className="mb-0.5 text-[11px] font-medium text-ember-700">{kindLabel(m.kind)} · automatic</p>}
                    <p>{m.body}</p>
                    <p className="mt-1 text-right text-[11px] text-zinc-400">{dateShort(m.at)} · {time(m.at)}</p>
                  </div>
                ))}
              </div>
              <StaffReply customer={open.customer.id} name={open.customer.name} />
            </Card>
          )}
        </div>
      )}
    </>
  );
}
