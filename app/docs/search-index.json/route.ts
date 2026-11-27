import { buildSearchIndex } from '@/lib/docs/vaults';

export const dynamic = 'force-static';

export function GET() {
  const index = buildSearchIndex();
  return Response.json(index);
}
