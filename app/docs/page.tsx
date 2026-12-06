import type { Metadata } from 'next';
import {
  getAvailableVaults,
  getVaultMetadataCategories,
  getDocContent,
} from '@/lib/docs/vaults';
import { DocsViewer } from '@/components/docs';
import { ThemeProvider, ColorSchemeProvider } from '@/components/theme';

export const metadata: Metadata = {
  title: 'Knowledge Base & Docs',
  robots: { index: false, follow: false },
};

const DEFAULT_VAULT = 'mental-model';
const SIDEBAR_WIDTH_BOOTSTRAP_SCRIPT = `try{var p=JSON.parse(localStorage.getItem('docs-ui-prefs-v1')||'null');if(p&&typeof p.leftPanelWidth==='number'&&isFinite(p.leftPanelWidth)){var w=Math.round(Math.max(200,Math.min(460,p.leftPanelWidth)));document.documentElement.style.setProperty('--docs-sidebar-w',w+'px');}}catch(e){}`;

export default function DocsAppPage() {
  const vaults = getAvailableVaults();
  const vaultMeta = Object.fromEntries(
    vaults.map((v) => {
      const categories = getVaultMetadataCategories(v.name);
      const files = categories.flatMap((c) => c.files);
      return [v.name, { categories, files }];
    })
  );

  const firstVault =
    vaults.find((v) => v.name === DEFAULT_VAULT)?.name ??
    vaults[0]?.name ??
    DEFAULT_VAULT;
  const firstSlug = vaultMeta[firstVault]?.files[0]?.slug ?? '';
  const firstContent = firstSlug ? getDocContent(firstVault, firstSlug) : null;

  return (
    <ThemeProvider defaultTheme="dark" disableTransitionOnChange>
      <ColorSchemeProvider>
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
      </ColorSchemeProvider>
    </ThemeProvider>
  );
}
