'use client';

import { useEffect, useState } from 'react';
import { Download, Share, SquarePlus, X } from 'lucide-react';

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export function InstallPrompt({ name, tone = 'guest' }: { name: string; tone?: 'guest' | 'staff' }) {
  const [event, setEvent] = useState<BIPEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [hidden, setHidden] = useState(true);
  const key = `regulars-install-dismissed-${tone}`;

  useEffect(() => {
    navigator.serviceWorker?.register('/sw.js').catch(() => {});
    const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone;
    if (standalone || localStorage.getItem(key)) return;
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    setIos(isIos);
    if (isIos) setHidden(false);
    const onPrompt = (e: Event) => { e.preventDefault(); setEvent(e as BIPEvent); setHidden(false); };
    const onInstalled = () => setHidden(true);
    addEventListener('beforeinstallprompt', onPrompt);
    addEventListener('appinstalled', onInstalled);
    return () => { removeEventListener('beforeinstallprompt', onPrompt); removeEventListener('appinstalled', onInstalled); };
  }, [key]);

  if (hidden) return null;
  const dismiss = () => { localStorage.setItem(key, '1'); setHidden(true); };

  if (tone === 'staff') {
    return event ? (
      <button type="button" onClick={async () => { await event.prompt(); setHidden(true); }} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-zinc-500 hover:text-zinc-900" data-install>
        <Download className="size-4" />Install dashboard app
      </button>
    ) : null;
  }

  return (
    <div className="pop-in relative mx-4 mt-4 rounded-2xl bg-[#1c1410] p-4 pr-10 text-white" data-install>
      <button type="button" onClick={dismiss} aria-label="Not now" className="absolute top-3 right-3 text-white/50 hover:text-white"><X className="size-4" /></button>
      <p className="text-sm font-semibold">Keep {name} on your phone</p>
      {ios ? (
        <p className="mt-1 text-xs leading-relaxed text-white/70">
          Tap <Share className="inline size-3.5 -translate-y-px" /> <b className="text-white">Share</b>, then <SquarePlus className="inline size-3.5 -translate-y-px" /> <b className="text-white">Add to Home Screen</b>. Then open it from your home screen to get your rewards and notifications.
        </p>
      ) : (
        <>
          <p className="mt-1 text-xs text-white/70">Add it to your home screen so your rewards are one tap away.</p>
          <button type="button" onClick={async () => { await event?.prompt(); setHidden(true); }} className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-ember-600 px-4 py-2 text-xs font-semibold"><Download className="size-3.5" />Install app</button>
        </>
      )}
    </div>
  );
}
