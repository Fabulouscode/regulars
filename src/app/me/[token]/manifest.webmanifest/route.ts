import { demoFromToken } from '@/server/context';
import { customerByToken } from '@/server/loyalty';
import { getSetting } from '@/server/settings';

export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const data = demoFromToken(token)?.run(() => ({ c: customerByToken(token), r: getSetting('restaurant') }));
  if (!data?.c) return new Response('Not found', { status: 404 });
  const l = encodeURIComponent(data.r.name[0]);
  return Response.json({
    name: data.r.name,
    short_name: data.r.name.length > 12 ? data.r.name.split(/\s+/)[0] : data.r.name,
    description: `Your rewards at ${data.r.name}`,
    id: `/me/${token}`,
    start_url: `/me/${token}`,
    scope: `/me/${token}`,
    display: 'standalone',
    background_color: '#f6f1ec',
    theme_color: '#1c1410',
    icons: [
      { src: `/app-icon/192?l=${l}`, sizes: '192x192', type: 'image/png' },
      { src: `/app-icon/512?l=${l}`, sizes: '512x512', type: 'image/png' },
      { src: `/app-icon/512?l=${l}`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }, { headers: { 'Content-Type': 'application/manifest+json' } });
}
