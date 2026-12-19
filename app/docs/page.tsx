import type { Metadata } from 'next';
import {
  getAvailableVaults,
  getVaultMetadataCategories,
  getDocContent,
} from '@/lib/docs/vaults';
import {
  DEFAULT_VAULT,
  DOCS_STORAGE_KEYS,
  MAX_SIDEBAR_WIDTH,
  MIN_SIDEBAR_WIDTH,
  SIDEBAR_CSS_WIDTH_VAR,
} from '@/lib/docs/vault-registry';
import { DocsViewer } from '@/components/docs';
import './docs.css';

export const metadata: Metadata = {
  title: 'Knowledge Base & Docs',
  robots: { index: false, follow: false },
};

function buildDocsBootstrapScript(
  firstVault: string,
  firstSlug: string
): string {
  return `(function(){try{var r=document.documentElement;r.setAttribute('data-docs-prehydrate','true');var p=null;try{p=JSON.parse(localStorage.getItem(${JSON.stringify(DOCS_STORAGE_KEYS.prefs)})||'null');}catch(e){}if(p&&typeof p==='object'&&!Array.isArray(p)){if(typeof p.leftPanelWidth==='number'&&isFinite(p.leftPanelWidth)){var w=Math.round(Math.max(${JSON.stringify(MIN_SIDEBAR_WIDTH)},Math.min(${JSON.stringify(MAX_SIDEBAR_WIDTH)},p.leftPanelWidth)));r.style.setProperty(${JSON.stringify(SIDEBAR_CSS_WIDTH_VAR)},w+'px');}var pt=p.appearance&&p.appearance.paperTheme;if(pt==='sepia'||pt==='dusk'||pt==='oled'){r.setAttribute('data-docs-paper',pt);}}var leftOpen=p&&typeof p.leftPanelOpen==='boolean'?p.leftPanelOpen:window.innerWidth>=1024;var rightOpen=p&&typeof p.rightPanelOpen==='boolean'?p.rightPanelOpen:window.innerWidth>=1440;if(!leftOpen)r.setAttribute('data-docs-left-closed','true');if(!rightOpen)r.setAttribute('data-docs-right-closed','true');var diff=false;try{var q=new URLSearchParams(window.location.search);var qv=q.get('vault');var qf=q.get('file');var qs=q.get('split');if((qv&&qv!==${JSON.stringify(firstVault)})||(qf&&qf!==${JSON.stringify(firstSlug)})||Boolean(qs)){diff=true;}}catch(e){}if(diff)r.setAttribute('data-docs-pending-target','true');}catch(e){}})();`;
}

export default function DocsAppPage() {
  const vaults = getAvailableVaults();
  const firstVault =
    vaults.find((v) => v.name === DEFAULT_VAULT)?.name ??
    vaults[0]?.name ??
    DEFAULT_VAULT;
  const defaultCategories = getVaultMetadataCategories(firstVault);
  const vaultMeta = {
    [firstVault]: { categories: defaultCategories, files: [] },
  };
  const firstSlug = defaultCategories[0]?.files[0]?.slug ?? '';
  const firstContent = firstSlug ? getDocContent(firstVault, firstSlug) : null;
  const docsBootstrapScript = buildDocsBootstrapScript(firstVault, firstSlug);

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: docsBootstrapScript }} />
      <DocsViewer
        vaults={vaults}
        vaultMeta={vaultMeta}
        initialDoc={
          firstContent !== null
            ? { vault: firstVault, slug: firstSlug, content: firstContent }
            : null
        }
      />
    </>
  );
}
