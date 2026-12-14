import { buildVaultManifest, getAvailableVaults } from '@/lib/docs/vaults';

export const dynamic = 'force-static';

export function generateStaticParams() {
  return getAvailableVaults().map((v) => ({
    manifest: `${v.name}.json`,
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
  const exists = getAvailableVaults().some((v) => v.name === vaultName);
  if (!exists) {
    return new Response('Not Found', { status: 404 });
  }
  return Response.json(buildVaultManifest(vaultName));
}
