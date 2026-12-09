'use client';

import { Printer } from 'lucide-react';
import { btn } from './ui';

export function PrintButton() {
  return <button type="button" onClick={() => window.print()} className={btn}><Printer className="size-4" />Print</button>;
}
