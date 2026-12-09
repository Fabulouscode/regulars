'use client';

import { useEffect, useState } from 'react';
import { Bell, BellRing, Loader2 } from 'lucide-react';

const toKey = (b64: string) => {
  const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
};

async function subscribe(token: string, publicKey: string) {
  const reg = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  const key = toKey(publicKey);
  const current = sub?.options.applicationServerKey;
  if (sub && current && !new Uint8Array(current).every((b, i) => b === key[i])) { await sub.unsubscribe(); sub = null; }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  const res = await fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, subscription: sub.toJSON() }) });
  if (!res.ok) throw new Error('subscribe failed');
}

export function NotifyButton({ token, publicKey, name }: { token: string; publicKey: string; name: string }) {
  const [state, setState] = useState<'hidden' | 'ask' | 'busy' | 'on' | 'blocked'>('hidden');

  useEffect(() => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return;
    if (Notification.permission === 'denied') { setState('blocked'); return; }
    if (Notification.permission === 'granted') {
      subscribe(token, publicKey).then(() => setState('on'), () => setState('ask'));
      return;
    }
    setState('ask');
  }, [token, publicKey]);

  async function turnOn() {
    setState('busy');
    try {
      if ((await Notification.requestPermission()) !== 'granted') { setState('blocked'); return; }
      await subscribe(token, publicKey);
      setState('on');
    } catch {
      setState('ask');
    }
  }

  if (state === 'hidden') return null;
  if (state === 'on') return <p className="mx-4 mt-3 flex items-center gap-1.5 text-xs text-zinc-500" data-push="on"><BellRing className="size-3.5 text-ember-600" />Notifications are on. We’ll let you know when a new reward arrives.</p>;
  if (state === 'blocked') return <p className="mx-4 mt-3 text-xs text-zinc-500" data-push="blocked">Notifications are blocked for this site. You can allow them in your browser settings.</p>;
  return (
    <div className="pop-in mx-4 mt-4 flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-zinc-200" data-push="ask">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ember-50 text-ember-600"><Bell className="size-5" /></span>
      <p className="min-w-0 flex-1 text-sm leading-snug"><b className="font-semibold">Never miss a reward</b><span className="block text-xs text-zinc-500">Get a notification when {name} sends you an offer.</span></p>
      <button type="button" onClick={turnOn} disabled={state === 'busy'} className="shrink-0 rounded-full bg-ember-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-60">{state === 'busy' ? <Loader2 className="size-4 animate-spin" /> : 'Turn on'}</button>
    </div>
  );
}
