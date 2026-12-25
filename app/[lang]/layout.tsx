import { Navbar, Footer, ScrollToTop } from '@/components/layout';
import { PortfolioViewProvider } from '@/components/theme';
import { buildPortfolioViewBootstrapScript } from '@/lib/portfolio-view';
import { resolveLocale, getTranslations } from '../i18n/settings';

const PORTFOLIO_VIEW_BOOTSTRAP_SCRIPT = buildPortfolioViewBootstrapScript();

interface Props {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}

export default async function LangLayout({ children, params }: Props) {
  const { lang: rawLang } = await params;
  const lang = resolveLocale(rawLang);
  const t = await getTranslations(lang);

  const skipLabel = lang === 'zh' ? '跳转到主要内容' : 'Skip to main content';

  return (
    <PortfolioViewProvider>
      <script
        dangerouslySetInnerHTML={{ __html: PORTFOLIO_VIEW_BOOTSTRAP_SCRIPT }}
      />
      <div className="min-h-dvh relative flex flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-accent focus:text-accent-foreground focus:font-bold focus:text-sm focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-background"
        >
          {skipLabel}
        </a>
        <Navbar nav={t.nav} />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full pt-24 md:pt-28 pb-12 md:pb-16 focus:outline-none"
        >
          {children}
        </main>

        <Footer footer={t.footer} links={t.intro.links} />
        <ScrollToTop />
      </div>
    </PortfolioViewProvider>
  );
}
