'use client';

import { useActionState } from 'react';
import { settingsAction, type State } from '@/app/actions';
import type { Restaurant } from '@/server/settings';
import { Alert, btn, input } from './ui';

export function SettingsForm({ r }: { r: Restaurant }) {
  const [state, action, pending] = useActionState<State, FormData>(settingsAction, undefined);
  const f = (name: keyof Restaurant, label: string, hint?: string) => (
    <label className="block text-sm font-medium">{label}{hint && <span className="ml-1 font-normal text-zinc-500">{hint}</span>}<input name={name} defaultValue={String(r[name])} className={`${input} mt-1.5`} /></label>
  );
  return (
    <form action={action} className="space-y-4">
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert tone="ok">{state.ok}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">{f('name', 'Restaurant name')}{f('city', 'City')}</div>
      {f('welcomeOffer', 'Welcome offer', '(after “Get …”)')}
      {f('birthdayOffer', 'Birthday offer')}
      {f('friendOffer', 'Bring-a-friend reward', '(the friend gets it on their first visit; the guest who invited them gets it after)')}
      {f('reviewUrl', 'Google review link')}
      <button disabled={pending} className={btn}>Save</button>
    </form>
  );
}
