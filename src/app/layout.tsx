import type { Metadata, Viewport } from 'next';
import { DM_Serif_Display, Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const sans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const mono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });
const serif = DM_Serif_Display({ variable: '--font-serif', weight: '400', subsets: ['latin'] });

export const metadata: Metadata = {
  title: { default: 'Regulars by ConceptLab', template: '%s · Regulars' },
  description: 'Turn first-time diners into regulars with one QR code.',
};
export const viewport: Viewport = { themeColor: '#ea580c' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${sans.variable} ${mono.variable} ${serif.variable} font-sans antialiased`}>{children}</body>
    </html>
  );
}
