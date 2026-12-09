import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-[#1c1410] px-6 text-center text-white">
      <div className="max-w-sm">
        <p className="font-serif text-3xl">This demo was reset</p>
        <p className="mt-3 text-sm text-white/70">Demo data is cleared from time to time, so this rewards page no longer exists. Scan the QR code on the table again, or join below.</p>
        <Link href="/join" className="mt-6 inline-flex rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#1c1410]">Join again</Link>
      </div>
    </main>
  );
}
