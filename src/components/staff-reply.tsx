'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { Loader2, SendHorizontal } from 'lucide-react';
import { staffReplyAction, type State } from '@/app/actions';

const SUGGESTIONS = ['Yes, we’ve reserved it for you. See you then!', 'Thanks for letting us know 🙏', 'Today’s specials: pepper soup, grilled tilapia and jollof with turkey.'];

export function StaffReply({ customer, name }: { customer: number; name: string }) {
  const [state, action, pending] = useActionState<State, FormData>(staffReplyAction, undefined);
  const [body, setBody] = useState('');
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok) setBody(''); if (state?.values?.body) setBody(state.values.body); }, [state]);
  return (
    <form ref={form} action={action} className="border-t border-zinc-100 p-4" data-staff-reply>
      <input type="hidden" name="customer" value={customer} />
      {state?.error && <p className="mb-2 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">{state.error}</p>}
      <div className="mb-2 flex gap-1.5 overflow-x-auto">
        {SUGGESTIONS.map((s) => <button key={s} type="button" onClick={() => setBody(s)} className="shrink-0 rounded-full bg-zinc-50 px-3 py-1 text-xs text-zinc-600 ring-1 ring-zinc-200 hover:ring-ember-300">{s.length > 34 ? s.slice(0, 32) + '…' : s}</button>)}
      </div>
      <div className="flex items-end gap-2">
        <textarea name="body" value={body} onChange={(e) => setBody(e.target.value)} rows={2} maxLength={500} placeholder={`Reply to ${name.split(' ')[0]}`}
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) form.current?.requestSubmit(); }}
          className="flex-1 resize-none rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm outline-none focus:border-ember-500 focus:ring-4 focus:ring-ember-100" />
        <button disabled={pending || !body.trim()} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-zinc-900 px-4 text-sm font-medium text-white disabled:opacity-40">
          {pending ? <Loader2 className="size-4 animate-spin" /> : <SendHorizontal className="size-4" />}Send
        </button>
      </div>
      <p className="mt-1.5 text-[11px] text-zinc-400">They get it as a message, and a notification if they turned them on.</p>
    </form>
  );
}
