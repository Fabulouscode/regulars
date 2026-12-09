import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { FeedbackForm } from '@/components/feedback-form';
import { first } from '@/lib/format';
import { demoFromToken } from '@/server/context';
import { customerByToken } from '@/server/loyalty';
import { getSetting } from '@/server/settings';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Rate your visit', robots: { index: false } };

export default async function Feedback({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const data = demoFromToken(token)?.run(() => ({ c: customerByToken(token), r: getSetting('restaurant') }));
  if (!data?.c) notFound();
  const { c, r } = data;
  return (
    <main className="min-h-dvh bg-[#1c1410] text-white">
      <div className="mx-auto max-w-md px-6 pt-12 pb-10 text-center">
        <p className="font-serif text-2xl">{r.name}</p>
        <h1 className="mt-8 text-2xl font-semibold">How was your visit, {first(c.name)}?</h1>
        <FeedbackForm token={token} back={`/me/${token}`} name={r.name} />
      </div>
    </main>
  );
}
