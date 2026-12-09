import QRCode from 'qrcode';
import { PrintButton } from '@/components/print-button';
import { PageHead } from '@/components/ui';
import { origin } from '@/server/origin';
import { getSetting } from '@/server/settings';
import { dashboardDemo } from '@/server/context';

export const metadata = { title: 'Table QR code' };

export default async function Qr() {
  const d = await dashboardDemo();
  const r = d.run(() => getSetting('restaurant'));
  const url = `${await origin()}/join?d=${d.id}`;
  const svg = await QRCode.toString(url, { type: 'svg', margin: 0, color: { dark: '#1c1410', light: '#ffffff' } });
  return (
    <>
      <div className="print:hidden"><PageHead title="Table QR code" subtitle="Print this card and put one on every table."><PrintButton /></PageHead></div>
      <div className="mx-auto w-full max-w-sm rounded-[28px] bg-[#1c1410] p-8 text-center text-white shadow-xl print:shadow-none">
        <p className="text-xs font-semibold tracking-[0.3em] text-ember-500 uppercase">{r.city}</p>
        <p className="mt-1 font-serif text-3xl">{r.name}</p>
        <p className="mt-6 font-serif text-2xl leading-tight">Scan for {r.welcomeOffer} on your next visit</p>
        <div className="mx-auto mt-6 w-48 rounded-2xl bg-white p-4" dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="mt-5 text-xs text-white/60">Takes 20 seconds · {url.replace(/^https?:\/\//, '')}</p>
      </div>
    </>
  );
}
