'use client';

import { useActionState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { redeemAction, type State } from '@/app/actions';
import { Alert, btn, input } from './ui';

export function RedeemForm() {
  const [state, action, pending] = useActionState<State, FormData>(redeemAction, undefined);
  return (
    <form action={action} className="space-y-4" key={state?.ok ?? 'r'}>
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <p className="pop-in flex items-start gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status"><CheckCircle2 className="mt-0.5 size-4 shrink-0" />{state.ok}</p>}
      <label className="block text-sm font-medium">Code on the guest’s phone
        <input name="code" autoFocus autoComplete="off" spellCheck={false} placeholder="APP-7K2Q" className={`${input} mt-1.5 font-mono text-lg tracking-widest uppercase`} required />
      </label>
      <button disabled={pending} className={`${btn} w-full`}>Redeem</button>
    </form>
  );
}
