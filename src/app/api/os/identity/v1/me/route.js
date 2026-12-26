import { getIdentityRequestContext } from '@/lib/kedu-identity/server';
import { identityMeResponse } from '@/lib/kedu-identity/api.mjs';

export const dynamic = 'force-dynamic';

export async function GET() {
  const context = await getIdentityRequestContext();
  return identityMeResponse(context);
}
