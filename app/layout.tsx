import type { Metadata, Viewport } from 'next';
import { ThemeProvider, ColorSchemeProvider } from '@/components/theme';
import { COLOR_SCHEME_NAMES, STORAGE_KEY } from '@/lib/color-schemes';
import { BASE_URL, META, OG_IMAGE, SITE_NAME } from '@/lib/seo';
import './globals.css';

const THEME_BOOTSTRAP_SCRIPT = `(function(){try{var r=document.documentElement;var t=localStorage.getItem('theme');var d=t==='light'?'light':t==='dark'?'dark':t==='system'?(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):'dark';r.classList.remove('light','dark');r.classList.add(d);r.style.colorScheme=d;var s=${JSON.stringify(COLOR_SCHEME_NAMES)};var c=localStorage.getItem(${JSON.stringify(STORAGE_KEY)});var a=c&&c!=='auto'&&s.indexOf(c)!==-1?c:s[new Date().getHours()%s.length];r.setAttribute('data-color-scheme',a);}catch(e){}})();`;

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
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
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: SITE_NAME,
      },
    ],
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
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
      </head>
      <body>
        <ThemeProvider defaultTheme="dark" disableTransitionOnChange>
          <ColorSchemeProvider>{children}</ColorSchemeProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
