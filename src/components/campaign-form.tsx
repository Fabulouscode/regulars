'use client';

import { useActionState, useState } from 'react';
import { Send } from 'lucide-react';
import { campaignAction, type State } from '@/app/actions';
import { Alert, btn, input } from './ui';

const hours = Array.from({ length: 24 }, (_, h) => [h, new Date(2000, 0, 1, h).toLocaleTimeString('en-GB', { hour: 'numeric', hour12: true })] as const);

export function CampaignForm({ audience, restaurant, weekday }: { audience: number; restaurant: string; weekday: string }) {
  const [state, action, pending] = useActionState<State, FormData>(campaignAction, undefined);
  const v = state?.values ?? {};
  const [body, setBody] = useState(v.body ?? `Hi {name}, it's a slow ${weekday} at ${restaurant} 🍗 Buy one, get one free wings, today from 3 to 6 PM.`);
  return (
    <form action={action} className="space-y-4" key={state?.ok ?? JSON.stringify(v)}>
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert tone="ok">{state.ok}</Alert>}
      <label className="block text-sm font-medium">Campaign name<input name="name" defaultValue={v.name ?? `Slow ${weekday} wings`} className={`${input} mt-1.5`} /></label>
      <label className="block text-sm font-medium">Offer<input name="offer" defaultValue={v.offer ?? 'Buy one, get one free wings'} className={`${input} mt-1.5`} /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm font-medium">From<select name="startHour" defaultValue={v.startHour ?? '15'} className={`${input} mt-1.5`}>{hours.map(([h, l]) => <option key={h} value={h}>{l}</option>)}</select></label>
        <label className="block text-sm font-medium">Until<select name="endHour" defaultValue={v.endHour ?? '18'} className={`${input} mt-1.5`}>{hours.slice(1).map(([h, l]) => <option key={h} value={h}>{l}</option>)}<option value="24">Midnight</option></select></label>
      </div>
      <label className="block text-sm font-medium">Message<textarea name="body" value={body} onChange={(e) => setBody(e.target.value)} rows={4} maxLength={300} className={`${input} mt-1.5`} /></label>
      <p className="text-xs text-zinc-500">Each customer gets their own code. <code className="font-mono">{'{name}'}</code> becomes their first name.</p>
      <button disabled={pending} className={`${btn} w-full`}><Send className="size-4" />Send to {audience} subscribed customers</button>
    </form>
  );
}
