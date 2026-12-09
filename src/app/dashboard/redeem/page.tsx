import { RedeemForm } from '@/components/redeem-form';
import { Card, PageHead } from '@/components/ui';

export const metadata = { title: 'Redeem a code' };

export default function Redeem() {
  return (
    <>
      <PageHead title="Redeem a code" subtitle="When a guest shows a reward on their phone, type the code here. Their visit and points are recorded." />
      <Card className="max-w-md"><div className="p-6"><RedeemForm /></div></Card>
    </>
  );
}
