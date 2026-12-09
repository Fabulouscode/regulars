'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Inbox, LayoutDashboard, Megaphone, QrCode, ScanLine, Settings, Star, Users } from 'lucide-react';

const ITEMS = [
  ['/dashboard', 'Overview', LayoutDashboard],
  ['/dashboard/inbox', 'Inbox', Inbox],
  ['/dashboard/redeem', 'Redeem a code', ScanLine],
  ['/dashboard/customers', 'Customers', Users],
  ['/dashboard/campaigns', 'Campaigns', Megaphone],
  ['/dashboard/reviews', 'Feedback', Star],
  ['/dashboard/qr', 'Table QR code', QrCode],
  ['/dashboard/settings', 'Settings', Settings],
] as const;

export function Nav({ unread = 0 }: { unread?: number }) {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col">
      {ITEMS.map(([href, label, Icon]) => {
        const on = href === '/dashboard' ? path === href : path.startsWith(href);
        return (
          <Link key={href} href={href} className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm ${on ? 'bg-zinc-100 font-medium text-zinc-900' : 'text-zinc-500 hover:text-zinc-900'}`}>
            <Icon className={`size-4 ${on ? 'text-ember-600' : ''}`} />{label}{href === '/dashboard/inbox' && unread > 0 && <span className="ml-auto rounded-full bg-ember-600 px-1.5 text-[11px] font-semibold text-white tabular-nums" data-unread>{unread}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
