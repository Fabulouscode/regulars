'use client';

import { useActionState } from 'react';
import { loginAction, type State } from '@/app/actions';
import { Alert, btn, input } from './ui';

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<State, FormData>(loginAction, undefined);
  return (
    <form action={action} className="mt-6 space-y-4">
      <input type="hidden" name="next" value={next} />
      {state?.error && <Alert>{state.error}</Alert>}
      <input name="password" type="password" autoFocus required autoComplete="current-password" placeholder="Password" className={input} />
      <button disabled={pending} className={`${btn} w-full`}>Continue</button>
    </form>
  );
}
