import { RotateCcw } from 'lucide-react';
import { resetAction } from '@/app/actions';
import { SettingsForm } from '@/components/settings-form';
import { Card, PageHead } from '@/components/ui';
import { getSetting } from '@/server/settings';
import { dashboardDemo } from '@/server/context';

export const metadata = { title: 'Settings' };

export default async function Settings() {
  const d = await dashboardDemo();
  const r = d.run(() => getSetting('restaurant'));
  return (
    <>
      <PageHead title="Settings" subtitle="Change the name and offers to match the restaurant you’re showing." />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card title="Restaurant"><div className="p-5"><SettingsForm r={r} /></div></Card>
        <Card title="Demo">
          <form action={resetAction} className="space-y-3 p-5">
            <p className="text-sm text-zinc-600">Start fresh before a demo: removes guests who joined, campaigns and feedback, resets the clock and reloads sample customers. Restaurant settings are kept. This demo belongs to this browser only; other presenters each have their own.</p>
            <button className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-red-700 ring-1 ring-red-200 hover:bg-red-50"><RotateCcw className="size-4" />Reset demo</button>
          </form>
        </Card>
      </div>
    </>
  );
}
