'use client';

import { useState } from 'react';
import { Check, Share2 } from 'lucide-react';

export function ShareLink({ url, label }: { url: string; label: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    if (navigator.share) {
      try { await navigator.share({ title: 'Join me', url }); return; } catch { /* cancelled */ }
    }
    await navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <div className="mt-2.5 space-y-1.5">
      <button type="button" onClick={share} className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-ember-600 py-2.5 text-sm font-semibold text-white">
        {copied ? <><Check className="size-4" />Link copied</> : <><Share2 className="size-4" />{label}</>}
      </button>
      <a href={url} className="block truncate text-center text-[11px] text-ember-700 underline" data-invite>{url}</a>
    </div>
  );
}
