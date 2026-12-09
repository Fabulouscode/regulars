import Link from 'next/link';
import { ArrowRight, Cake, Gift, Megaphone, QrCode, RefreshCcw, Star, UserPlus } from 'lucide-react';

const STEPS = [
  [QrCode, 'Scan', 'A QR code on the table offers a free appetizer. Guests join in 20 seconds.'],
  [Gift, 'Welcome', 'Their reward code arrives on their phone straight away.'],
  [Star, 'Review', 'After the meal: how was it? Happy guests go to Google; unhappy ones tell you privately.'],
  [RefreshCcw, 'Come back', 'Day 7: “We still owe you a free appetizer!”'],
  [Cake, 'Birthday', 'A dessert offer a week before, and a greeting on the day.'],
  [UserPlus, 'Bring a friend', 'Guests invite friends by WhatsApp or QR. They’re rewarded when the friend actually comes in.'],
  [Megaphone, 'Fill slow days', 'One campaign to subscribed customers: BOGO wings, 3–6 PM.'],
] as const;

export default function Home() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-16">
      <p className="text-sm font-medium text-ember-700">Regulars · a ConceptLab demo</p>
      <h1 className="mt-3 max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">Turn first-time diners into regulars, with one QR code.</h1>
      <p className="mt-4 max-w-xl text-lg text-zinc-600">Capture guests, follow up automatically, collect reviews, reward loyalty and fill slow days, without chasing a single customer by hand.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-5 py-3 text-sm font-medium text-white hover:bg-zinc-800">Open the restaurant dashboard <ArrowRight className="size-4" /></Link>
        <Link href="/join" className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-medium ring-1 ring-zinc-300 hover:bg-white">Join as a guest</Link>
      </div>

      <ol className="mt-14 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(([Icon, t, d], i) => (
          <li key={t} className="rounded-2xl bg-white p-5 ring-1 ring-zinc-200">
            <span className="flex items-center gap-2 text-xs font-medium text-zinc-400"><span className="grid size-7 place-items-center rounded-lg bg-ember-50 text-ember-600"><Icon className="size-4" /></span>{i + 1}</span>
            <p className="mt-3 font-medium">{t}</p>
            <p className="mt-1 text-sm text-zinc-500">{d}</p>
          </li>
        ))}
      </ol>

      <section className="mt-14 rounded-2xl bg-white p-6 ring-1 ring-zinc-200">
        <h2 className="font-semibold">Running the demo</h2>
        <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-zinc-600">
          <li>Open the dashboard on your laptop. Hand the client your phone, or let them scan the QR code with theirs.</li>
          <li>They join as a guest and get the welcome code instantly. The dashboard’s live activity updates.</li>
          <li>Press <b>+2 hours</b> on the demo clock: the feedback request arrives. Rate 5 stars to see the Google review step.</li>
          <li>Press <b>+7 days</b>: “we still owe you” arrives. Type their code in <b>Redeem a code</b> to record the visit.</li>
          <li>On the guest’s phone, use the invite card to bring a friend. When you redeem the friend’s code, the first guest gets their reward.</li>
          <li>Use the birthday button on the clock to show the birthday treat.</li>
          <li>In <b>Campaigns</b>, send the slow-Monday offer, then move the clock forward and watch visits come in.</li>
        </ol>
      </section>
    </main>
  );
}
