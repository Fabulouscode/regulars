import Link from 'next/link';
import { Nav } from '@/components/nav';
import { DemoClock } from '@/components/demo-clock';
import { ensureSeeded, runAutomations } from '@/server/loyalty';
import { getSetting } from '@/server/settings';

export const dynamic = 'force-dynamic';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  ensureSeeded();
  runAutomations();
  const r = getSetting('restaurant');
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[232px_1fr]">
      <aside className="border-b border-zinc-200 bg-white px-4 py-4 lg:sticky lg:top-0 lg:h-dvh lg:border-r lg:border-b-0 lg:py-6">
        <Link href="/dashboard" className="flex items-center gap-2.5 px-2">
          <span className="grid size-8 place-items-center rounded-lg bg-ember-600 font-serif text-white">{r.name[0]}</span>
          <span className="min-w-0"><b className="block truncate text-sm font-semibold">{r.name}</b><span className="block text-xs text-zinc-500">Regulars</span></span>
        </Link>
        <div className="mt-5 lg:mt-8"><Nav /></div>
      </aside>
      <div className="min-w-0">
        <DemoClock />
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
