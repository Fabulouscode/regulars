'use client';

import { useActionState } from 'react';
import { Loader2 } from 'lucide-react';
import { joinAction, type State } from '@/app/actions';

const field = 'mt-1.5 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3.5 text-base text-white outline-none placeholder:text-white/30 focus:border-ember-500 focus:bg-white/10';

export function JoinForm({ ref_, demo }: { ref_: string; demo: string }) {
  const [state, action, pending] = useActionState<State, FormData>(joinAction, undefined);
  const v = state?.values ?? {};
  return (
    <form action={action} className="mt-8 space-y-4" key={JSON.stringify(v)}>
      <input type="hidden" name="ref" value={ref_} />
      <input type="hidden" name="d" value={demo} />
      {state?.error && <p className="rounded-2xl bg-red-500/15 px-4 py-3 text-sm text-red-200" role="alert">{state.error}</p>}
      <label className="block text-sm font-medium text-white/80">Your name<input name="name" autoComplete="name" defaultValue={v.name} required className={field} placeholder="Emily Johnson" /></label>
      <label className="block text-sm font-medium text-white/80">Email<input name="email" type="email" autoComplete="email" defaultValue={v.email} required className={field} placeholder="emily@example.com" /></label>
      <label className="block text-sm font-medium text-white/80">Phone number<input name="phone" type="tel" autoComplete="tel" defaultValue={v.phone} required className={field} placeholder="+234 803 000 0000" /></label>
      <label className="block text-sm font-medium text-white/80">Birthday <span className="text-white/40">(for a birthday treat)</span><input name="birthday" type="date" defaultValue={v.birthday} required className={`${field} [color-scheme:dark]`} /></label>
      <label className="flex items-start gap-3 pt-1 text-sm text-white/70">
        <input type="checkbox" name="consent" defaultChecked className="mt-0.5 size-5 shrink-0 accent-ember-600" />
        <span>Send me offers and news. I can stop them at any time.</span>
      </label>
      <button disabled={pending} className="flex w-full items-center justify-center gap-2 rounded-full bg-white py-4 text-base font-semibold text-[#1c1410] transition hover:bg-ember-50 disabled:opacity-60">
        {pending && <Loader2 className="size-4 animate-spin" />}Get my reward
      </button>
    </form>
  );
}
