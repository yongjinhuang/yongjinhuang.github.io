import {
  buildVaultSearchShard,
  getAvailableVaultNames,
  hasServerVault,
} from '@/lib/docs/vaults';

export const dynamic = 'force-static';

export function generateStaticParams() {
  return getAvailableVaultNames().map((name) => ({
    shard: `${name}.json`,
  }));
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ shard: string }> }
) {
  const { shard } = await context.params;
  if (!shard.endsWith('.json')) {
    return new Response('Not Found', { status: 404 });
  }
  const vaultName = shard.slice(0, -'.json'.length);
  if (!hasServerVault(vaultName)) {
    return new Response('Not Found', { status: 404 });
  }
  return Response.json(buildVaultSearchShard(vaultName));
}
