import { CalendarClock, Cake, RotateCcw } from 'lucide-react';
import { clockAction } from '@/app/actions';
import { db, type Customer } from '@/server/db';
import type { Demo } from '@/server/context';
import { nextBirthday } from '@/server/loyalty';
import { DAY, HOUR, getSetting, now } from '@/server/settings';
import { dateTime, first } from '@/lib/format';

const b = 'rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-700 ring-1 ring-zinc-200 hover:bg-zinc-50';

export function DemoClock({ d }: { d: Demo }) {
  const { at, offset, guest } = d.run(() => ({
    at: now(),
    offset: getSetting('clock').offset,
    guest: db.prepare('select * from customers where demo = 0 order by joined_at limit 1').get() as Customer | undefined,
  }));
  const bday = guest ? nextBirthday(guest.birthday, at) : null;
  const weekBefore = bday ? bday - 6 * DAY + 10 * HOUR : null;
  const ahead = Math.round(offset / DAY);
  return (
    <div className="border-b border-ember-100 bg-ember-50/60 px-4 py-2.5 sm:px-8">
      <form action={clockAction} className="mx-auto flex max-w-6xl flex-wrap items-center gap-2">
        <span className="mr-1 flex items-center gap-2 text-xs text-ember-700"><CalendarClock className="size-4" /><b className="font-semibold">Demo clock</b><span className="tabular-nums" data-clock>{dateTime(at)}</span>{offset > 0 && <span className="text-ember-600/70">({ahead > 0 ? `+${ahead} day${ahead === 1 ? '' : 's'}` : 'later today'})</span>}</span>
        <span className="ml-auto flex flex-wrap gap-1.5">
          <button name="jump" value="1h" className={b}>+2 hours</button>
          <button name="jump" value="1d" className={b}>+1 day</button>
          <button name="jump" value="7d" className={b}>+7 days</button>
          {guest && weekBefore && weekBefore > at && <button name="jump" value={`to:${weekBefore}`} className={`${b} inline-flex items-center gap-1`}><Cake className="size-3.5" />{first(guest.name)}’s birthday week</button>}
          {guest && bday && weekBefore && weekBefore <= at && bday > at && <button name="jump" value={`to:${bday + 9 * HOUR}`} className={`${b} inline-flex items-center gap-1`}><Cake className="size-3.5" />{first(guest.name)}’s birthday</button>}
          {offset > 0 && <button name="jump" value="reset" className={`${b} inline-flex items-center gap-1`}><RotateCcw className="size-3.5" />Back to now</button>}
        </span>
      </form>
    </div>
  );
}
