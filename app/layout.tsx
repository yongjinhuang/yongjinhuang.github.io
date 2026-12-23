import type { Metadata, Viewport } from 'next';
import { ThemeProvider, ColorSchemeProvider } from '@/components/theme';
import {
  AUTO_ROTATION_SCHEMES,
  COLOR_SCHEME_NAMES,
  DEFAULT_THEME,
  STORAGE_KEY,
  THEME_MEDIA_QUERY,
  THEME_STORAGE_KEY,
} from '@/lib/color-schemes';
import { BASE_URL, META, OG_IMAGES, SITE_NAME } from '@/lib/seo';
import './globals.css';

const CRITICAL_THEME_CSS =
  'html{background:#fafaf9;color:#171717}html.dark{background:#0c0c0e;color:#ededed}';

const THEME_BOOTSTRAP_SCRIPT = `(function(){try{var r=document.documentElement;var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});var d=t==='light'?'light':t==='dark'?'dark':t==='system'?(window.matchMedia(${JSON.stringify(THEME_MEDIA_QUERY)}).matches?'dark':'light'):${JSON.stringify(DEFAULT_THEME)};r.classList.remove('light','dark');r.classList.add(d);r.style.colorScheme=d;var s=${JSON.stringify(COLOR_SCHEME_NAMES)};var u=${JSON.stringify(AUTO_ROTATION_SCHEMES)};var c=localStorage.getItem(${JSON.stringify(STORAGE_KEY)});var m=Boolean(c&&s.indexOf(c)!==-1);var a=m?c:u[new Date().getHours()%u.length];r.setAttribute('data-color-scheme',a);r.setAttribute('data-color-mode',m?'manual':'auto');}catch(e){}})();`;

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fafaf9' },
    { media: '(prefers-color-scheme: dark)', color: '#0c0c0e' },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: META.en.homeTitle,
    template: '%s | Yongjin Huang',
  },
  description: META.en.homeDescription,
  keywords: [
    'Yongjin Huang',
    'software engineer',
    'full-stack engineer',
    'AI platform engineer',
    'Cognizant',
    'Shopee',
    'Huawei',
    'Python',
    'Java',
    'Go',
    'TypeScript',
    'React',
    'distributed systems',
    'Shanghai',
  ],
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    images: OG_IMAGES,
  },
  twitter: { card: 'summary_large_image' },
  manifest: '/manifest.json',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={DEFAULT_THEME} suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: CRITICAL_THEME_CSS }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
        <link
          rel="preload"
          href="/fonts/plus-jakarta-sans-v12-latin-regular.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/plus-jakarta-sans-v12-latin-700.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <ThemeProvider defaultTheme={DEFAULT_THEME} disableTransitionOnChange>
          <ColorSchemeProvider>{children}</ColorSchemeProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
