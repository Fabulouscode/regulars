'use client';

import { useEffect, useRef } from 'react';

export function ScrollToEnd({ count }: { count: number }) {
  const seen = useRef(0);
  const marker = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (count > seen.current && seen.current > 0) marker.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    seen.current = count;
  }, [count]);
  return <div ref={marker} />;
}
