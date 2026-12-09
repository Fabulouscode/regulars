'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, SendHorizontal } from 'lucide-react';
import { guestReplyAction, type State } from '@/app/actions';

export function ReplyBox({ token, subscribed }: { token: string; subscribed: boolean }) {
  const [state, action, pending] = useActionState<State, FormData>(guestReplyAction, undefined);
  const [body, setBody] = useState('');
  const form = useRef<HTMLFormElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (state?.ok) { setBody(''); router.refresh(); }
    if (state?.values?.body) setBody(state.values.body);
  }, [state, router]);

  const quick = (text: string) => { setBody(text); requestAnimationFrame(() => form.current?.requestSubmit()); };
  const chips = ['Book a table', 'What’s on the menu today?', subscribed ? 'STOP offers' : 'START offers'];

  return (
    <form ref={form} action={action} className="sticky bottom-0 border-t border-zinc-200 bg-[#f6f1ec]/95 px-3 pt-2 pb-3 backdrop-blur" data-reply>
      <input type="hidden" name="token" value={token} />
      {state?.error && <p className="mb-2 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">{state.error}</p>}
      <div className="mb-2 flex gap-1.5 overflow-x-auto">
        {chips.map((c) => (
          <button key={c} type="button" disabled={pending} onClick={() => quick(c.replace(' offers', ''))} className="shrink-0 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 ring-1 ring-zinc-200 hover:ring-ember-300">{c}</button>
        ))}
      </div>
      <div className="flex items-end gap-2">
        <textarea name="body" value={body} onChange={(e) => setBody(e.target.value)} rows={1} maxLength={500} placeholder="Message the restaurant"
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (body.trim()) form.current?.requestSubmit(); } }}
          className="max-h-28 min-h-11 flex-1 resize-none rounded-2xl border border-zinc-200 bg-white px-4 py-2.5 text-[15px] outline-none focus:border-ember-500" />
        <button disabled={pending || !body.trim()} aria-label="Send" className="grid size-11 shrink-0 place-items-center rounded-full bg-ember-600 text-white disabled:opacity-40">
          {pending ? <Loader2 className="size-5 animate-spin" /> : <SendHorizontal className="size-5" />}
        </button>
      </div>
    </form>
  );
}
