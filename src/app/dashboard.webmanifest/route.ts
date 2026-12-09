export function GET() {
  return Response.json({
    name: 'Regulars dashboard',
    short_name: 'Regulars',
    id: '/dashboard',
    start_url: '/dashboard',
    scope: '/dashboard',
    display: 'standalone',
    background_color: '#fafafa',
    theme_color: '#ea580c',
    icons: [
      { src: '/app-icon/192?l=R', sizes: '192x192', type: 'image/png' },
      { src: '/app-icon/512?l=R', sizes: '512x512', type: 'image/png' },
      { src: '/app-icon/512?l=R', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }, { headers: { 'Content-Type': 'application/manifest+json' } });
}
