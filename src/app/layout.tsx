import type { Metadata, Viewport } from 'next';
import { EDITORIAL_FONT_VARIABLES } from './_lib/fonts';
import './globals.css';

const site = 'https://midnight-lofi.vercel.app';
const title = 'Midnight Lofi · 밤의 작은 거실';
const description = '빈티지 TV, 낮은 조명, 좋아하는 음악. 당신의 속도로 쉬고 집중하는 밤의 작은 거실.';

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title,
  description,
  applicationName: 'Midnight Lofi',
  alternates: { canonical: '/' },
  openGraph: { type: 'website', locale: 'ko_KR', url: site, siteName: 'Midnight Lofi', title, description },
  twitter: { card: 'summary_large_image', title, description },
  robots: { index: true, follow: true },
  keywords: ['로파이 음악', '집중 타이머', '빈티지 TV', 'lofi jazz', 'Midnight Lofi'],
  icons: {
    icon: '/icon.svg',
    apple: { url: new URL('/apple-icon.png', site), sizes: '180x180', type: 'image/png' },
  },
};
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0d0804',
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" className={EDITORIAL_FONT_VARIABLES}>
      <body>{children}</body>
    </html>
  );
}
