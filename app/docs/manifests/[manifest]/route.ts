import {
  buildVaultManifest,
  getAvailableVaultNames,
  hasServerVault,
} from '@/lib/docs/vaults';

export const dynamic = 'force-static';

export function generateStaticParams() {
  return getAvailableVaultNames().map((name) => ({
    manifest: `${name}.json`,
  }));
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ manifest: string }> }
) {
  const { manifest } = await context.params;
  if (!manifest.endsWith('.json')) {
    return new Response('Not Found', { status: 404 });
  }
  const vaultName = manifest.slice(0, -'.json'.length);
  if (!hasServerVault(vaultName)) {
    return new Response('Not Found', { status: 404 });
  }
  return Response.json(buildVaultManifest(vaultName));
}
