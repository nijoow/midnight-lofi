import {
  Cormorant_Garamond,
  IBM_Plex_Mono,
  IBM_Plex_Sans_KR,
} from 'next/font/google';

// Midnight Editorial (SIL OFL 1.1)
const cormorantGaramond = Cormorant_Garamond({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
  preload: false,
});

const ibmPlexSansKr = IBM_Plex_Sans_KR({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-plex-kr',
  display: 'swap',
  preload: false,
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-plex-mono',
  display: 'swap',
  preload: false,
});

export const EDITORIAL_FONT_VARIABLES = [
  cormorantGaramond.variable,
  ibmPlexSansKr.variable,
  ibmPlexMono.variable,
].join(' ');
