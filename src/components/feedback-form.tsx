'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { ExternalLink, Star } from 'lucide-react';
import { feedbackAction, type State } from '@/app/actions';

export function FeedbackForm({ token, back, name }: { token: string; back: string; name: string }) {
  const [state, action, pending] = useActionState<State, FormData>(feedbackAction, undefined);
  const [rating, setRating] = useState(0);

  if (state?.ok === 'review') {
    return (
      <div className="pop-in mt-8 space-y-4" data-result="review">
        <p className="text-lg">Thank you! We’re so glad you enjoyed it. 🧡</p>
        <p className="text-sm text-white/70">Would you share that on Google? It really helps a local restaurant like {name}.</p>
        <a href={state.review} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 rounded-full bg-white py-4 font-semibold text-[#1c1410]">Leave a Google review <ExternalLink className="size-4" /></a>
        <Link href={back} className="block text-sm text-white/60 underline">Back to my rewards</Link>
      </div>
    );
  }
  if (state?.ok === 'private') {
    return (
      <div className="pop-in mt-8 space-y-4" data-result="private">
        <p className="text-lg">Thank you for telling us.</p>
        <p className="text-sm text-white/70">Your feedback goes straight to the manager, and we’ll use it to do better next time.</p>
        <Link href={back} className="block text-sm text-white/60 underline">Back to my rewards</Link>
      </div>
    );
  }

  return (
    <form action={action} className="mt-8 space-y-6">
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="rating" value={rating || ''} />
      {state?.error && <p className="rounded-2xl bg-red-500/15 px-4 py-3 text-sm text-red-200">{state.error}</p>}
      <div className="flex justify-center gap-2" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => setRating(n)} className="p-1">
            <Star className={`size-11 transition ${n <= rating ? 'fill-ember-500 text-ember-500' : 'text-white/25'}`} />
          </button>
        ))}
      </div>
      {rating > 0 && rating <= 3 && (
        <textarea name="comment" rows={3} maxLength={500} placeholder="What could we do better?" className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none placeholder:text-white/30 focus:border-ember-500" />
      )}
      <button disabled={!rating || pending} className="w-full rounded-full bg-ember-600 py-4 font-semibold text-white disabled:opacity-40">Send</button>
    </form>
  );
}
