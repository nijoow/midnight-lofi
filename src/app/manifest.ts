import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Midnight Lofi · 밤의 작은 거실',
    short_name: 'Midnight Lofi',
    description: '빈티지 TV로 로파이 음악을 듣고 집중하는 작은 거실.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0d0804',
    theme_color: '#0d0804',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  };
}
