const NO_STORE = 'private, no-store, max-age=0';

function jsonResponse(body, status) {
  return Response.json(body, {
    status,
    headers: {
      'Cache-Control': NO_STORE,
      'X-Content-Type-Options': 'nosniff',
      Vary: 'Cookie',
    },
  });
}

/** Convert a server-resolved Identity context to the minimum safe `/me` DTO. */
export function identityMeResponse(context) {
  if (!context || context.mode === 'sign_in_unavailable' || context.mode === 'service_unavailable') {
    return jsonResponse({ error: 'identity_unavailable' }, 503);
  }
  if (!context.authenticated) return jsonResponse({ error: 'authentication_required' }, 401);
  if (context.mode !== 'authorized' || !context.principal || !Array.isArray(context.memberships)) {
    return jsonResponse({ error: 'access_denied' }, 403);
  }

  const { id: principalId, displayName } = context.principal;
  if (typeof principalId !== 'string' || typeof displayName !== 'string') {
    return jsonResponse({ error: 'identity_unavailable' }, 503);
  }

  const memberships = context.memberships.map((membership) => {
    const tenant = membership?.tenant;
    if (typeof membership?.id !== 'string'
      || typeof tenant?.id !== 'string'
      || typeof tenant?.slug !== 'string'
      || typeof tenant?.displayName !== 'string') return null;
    return {
      id: membership.id,
      tenant: { id: tenant.id, slug: tenant.slug, displayName: tenant.displayName },
    };
  });
  if (memberships.some((membership) => membership === null)) {
    return jsonResponse({ error: 'identity_unavailable' }, 503);
  }

  return jsonResponse({
    principal: { id: principalId, displayName },
    memberships,
  }, 200);
}
