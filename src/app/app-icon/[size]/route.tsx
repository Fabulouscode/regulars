import { ImageResponse } from 'next/og';

export async function GET(req: Request, { params }: { params: Promise<{ size: string }> }) {
  const size = Math.min(1024, Math.max(48, Number((await params).size) || 192));
  const letter = (new URL(req.url).searchParams.get('l') ?? 'R').slice(0, 1).toUpperCase();
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #f97316, #c2410c)', color: 'white', fontSize: size * 0.56, fontWeight: 700, fontFamily: 'serif' }}>
        {letter}
      </div>
    ),
    { width: size, height: size, headers: { 'Cache-Control': 'public, max-age=86400' } },
  );
}
