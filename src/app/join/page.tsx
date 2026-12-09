import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { JoinForm } from '@/components/join-form';
import { isDemoId } from '@/lib/demo-id';
import { demo } from '@/server/context';
import { getSetting } from '@/server/settings';
import { db } from '@/server/db';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Join' };

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ ref?: string; d?: string }> }) {
  const { ref, d } = await searchParams;
  if (!isDemoId(d)) notFound();
  const { r, inviter } = demo(d).run(() => ({
    r: getSetting('restaurant'),
    inviter: ref ? db.prepare('select name from customers where referral_code = ?').get(ref.toUpperCase()) as { name: string } | undefined : undefined,
  }));
  return (
    <main className="min-h-dvh bg-[#1c1410] text-white">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pt-10 pb-8">
        <p className="text-center text-xs font-semibold tracking-[0.3em] text-ember-500 uppercase">{r.city}</p>
        <h1 className="mt-2 text-center font-serif text-4xl">{r.name}</h1>
        <div className="mt-8 rounded-3xl bg-gradient-to-br from-ember-500 to-ember-700 p-6 text-center shadow-2xl shadow-ember-700/30">
          {inviter ? (
            <>
              <p className="text-sm font-semibold text-white/80">{inviter.name.split(' ')[0]} invited you</p>
              <p className="mt-1 font-serif text-3xl leading-tight">Get {r.friendOffer} on your first visit</p>
              <p className="mt-2 text-sm text-white/85">Plus {r.welcomeOffer} on your next visit.</p>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold text-white/80">Scan, join, enjoy</p>
              <p className="mt-1 font-serif text-3xl leading-tight">Get {r.welcomeOffer} on your next visit</p>
              <p className="mt-2 text-sm text-white/85">Valid for {r.welcomeDays} days. Takes 20 seconds.</p>
            </>
          )}
        </div>
        <JoinForm ref_={ref ?? ''} demo={d} />
        <p className="mt-auto pt-8 text-center text-[11px] text-white/40">Powered by Regulars · ConceptLab</p>
      </div>
    </main>
  );
}
