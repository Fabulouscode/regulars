'use client';

import { useState } from 'react';
import { Check, Copy, Lock, QrCode, Share2, UserPlus } from 'lucide-react';

type Props = { url: string; qr: string; restaurant: string; offer: string; points: number; needed: number; invited: number };

export function InviteCard({ url, qr, restaurant, offer, points, needed, invited }: Props) {
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const unlocked = points >= needed;
  const text = `Join me at ${restaurant}! Sign up with my link and we both get ${offer}: ${url}`;

  if (!unlocked) {
    return (
      <section className="mx-4 mt-4 flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-zinc-200" data-invite-card="locked">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-zinc-100 text-zinc-400"><Lock className="size-4" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">Bring a friend, you both get {offer}</p>
          <p className="mt-0.5 text-xs text-zinc-500">Unlocks after your first visit · {points} of {needed} points</p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-100"><div className="h-full rounded-full bg-ember-500" style={{ width: `${Math.min(100, (points / needed) * 100)}%` }} /></div>
        </div>
      </section>
    );
  }

  async function share() {
    if (navigator.share) {
      try { await navigator.share({ title: restaurant, text, url }); return; } catch { /* cancelled */ }
    }
    copy();
  }
  async function copy() {
    await navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <section className="pop-in mx-4 mt-4 rounded-2xl bg-white p-4 ring-1 ring-ember-200" data-invite-card="open">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ember-50 text-ember-600"><UserPlus className="size-5" /></span>
        <div className="min-w-0">
          <p className="text-sm font-semibold">Bring a friend, you both get {offer}</p>
          <p className="mt-0.5 text-xs text-zinc-500">{invited ? `${invited} friend${invited === 1 ? ' has' : 's have'} joined with your link.` : 'Send your link, or let them scan your code at the table.'}</p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1.5 rounded-xl bg-[#1fa855] py-2.5 text-sm font-semibold text-white" data-whatsapp>
          <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.1 5.1 0 0 0 1.1 2.7 11.6 11.6 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" /></svg>
          WhatsApp
        </a>
        <button type="button" onClick={share} className="flex items-center justify-center gap-1.5 rounded-xl bg-ember-600 py-2.5 text-sm font-semibold text-white">
          {copied ? <><Check className="size-4" />Copied</> : <><Share2 className="size-4" />Share</>}
        </button>
        <button type="button" onClick={copy} className="flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-medium ring-1 ring-zinc-200"><Copy className="size-4" />Copy link</button>
        <button type="button" onClick={() => setShowQr(!showQr)} className="flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-medium ring-1 ring-zinc-200" aria-expanded={showQr}><QrCode className="size-4" />{showQr ? 'Hide code' : 'Show code'}</button>
      </div>
      {showQr && (
        <div className="pop-in mt-3 text-center" data-invite-qr>
          <div className="mx-auto w-44 rounded-xl bg-white p-3 ring-1 ring-zinc-200" dangerouslySetInnerHTML={{ __html: qr }} />
          <p className="mt-2 text-xs text-zinc-500">Your friend scans this with their phone camera.</p>
        </div>
      )}
      <a href={url} className="mt-3 block truncate text-center text-[11px] text-ember-700" data-invite>{url}</a>
    </section>
  );
}
