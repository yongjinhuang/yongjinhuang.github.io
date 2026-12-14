import type { Metadata } from 'next';
import {
  getAvailableVaults,
  getVaultMetadataCategories,
  getDocContent,
} from '@/lib/docs/vaults';
import { DEFAULT_VAULT } from '@/lib/docs/vault-registry';
import { DocsViewer } from '@/components/docs';
import './docs.css';

export const metadata: Metadata = {
  title: 'Knowledge Base & Docs',
  robots: { index: false, follow: false },
};

const SIDEBAR_WIDTH_BOOTSTRAP_SCRIPT = `try{var p=JSON.parse(localStorage.getItem('docs-ui-prefs-v1')||'null');if(p&&typeof p.leftPanelWidth==='number'&&isFinite(p.leftPanelWidth)){var w=Math.round(Math.max(200,Math.min(460,p.leftPanelWidth)));document.documentElement.style.setProperty('--docs-sidebar-w',w+'px');}}catch(e){}`;

export default function DocsAppPage() {
  const vaults = getAvailableVaults();
  const vaultMeta = Object.fromEntries(
    vaults.map((v) => {
      const categories = getVaultMetadataCategories(v.name);
      return [v.name, { categories, files: [] }];
    })
  );

  const firstVault =
    vaults.find((v) => v.name === DEFAULT_VAULT)?.name ??
    vaults[0]?.name ??
    DEFAULT_VAULT;
  const firstSlug = vaultMeta[firstVault]?.categories[0]?.files[0]?.slug ?? '';
  const firstContent = firstSlug ? getDocContent(firstVault, firstSlug) : null;

  return (
    <>
      <script
        dangerouslySetInnerHTML={{ __html: SIDEBAR_WIDTH_BOOTSTRAP_SCRIPT }}
      />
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
