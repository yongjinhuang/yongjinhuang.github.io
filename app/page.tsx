import type { Metadata } from 'next';
import { i18n, PORTFOLIO_LOCALE_STORAGE_KEY } from './i18n/settings';
import { buildHomeMetadata } from '@/lib/seo';

const DEFAULT_LOCALE = i18n.defaultLocale;

const LOCALE_REDIRECT_SCRIPT = `(function(){var s=window.location.search+window.location.hash;try{var l=localStorage.getItem(${JSON.stringify(PORTFOLIO_LOCALE_STORAGE_KEY)});window.location.replace('/'+(l==='zh'?'zh':${JSON.stringify(DEFAULT_LOCALE)})+s);}catch(e){window.location.replace('/${DEFAULT_LOCALE}'+s);}})();`;

export const metadata: Metadata = buildHomeMetadata(DEFAULT_LOCALE);

export default function Home() {
  return (
    <>
      <meta httpEquiv="refresh" content={`0;url=/${DEFAULT_LOCALE}`} />
      <script dangerouslySetInnerHTML={{ __html: LOCALE_REDIRECT_SCRIPT }} />
      <a href={`/${DEFAULT_LOCALE}`} className="sr-only">
        Yongjin Huang — Portfolio
      </a>
    </>
  );
}
