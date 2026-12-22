#!/usr/bin/env node

const SANDBOX_TOKEN_URL = 'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials';

async function main() {
  const configuredEnvironment = (process.env.DARAJA_ENVIRONMENT || 'sandbox').trim().toLowerCase();
  if (configuredEnvironment !== 'sandbox') {
    console.error('Refusing to run: this verifier is restricted to DARAJA_ENVIRONMENT=sandbox.');
    process.exitCode = 2;
    return;
  }

  const consumerKey = process.env.DARAJA_CONSUMER_KEY?.trim();
  const consumerSecret = process.env.DARAJA_CONSUMER_SECRET?.trim();
  const missing = [
    !consumerKey && 'DARAJA_CONSUMER_KEY',
    !consumerSecret && 'DARAJA_CONSUMER_SECRET',
  ].filter(Boolean);

  if (missing.length) {
    console.error(`Missing required environment variables: ${missing.join(', ')}`);
    process.exitCode = 2;
    return;
  }

  const authorization = Buffer.from(`${consumerKey}:${consumerSecret}`, 'utf8').toString('base64');
  let response;
  try {
    response = await fetch(SANDBOX_TOKEN_URL, {
      method: 'GET',
      headers: { Authorization: `Basic ${authorization}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(12_000),
    });
  } catch {
    console.error('Daraja Sandbox OAuth request failed before a response was received. Check connectivity and try again.');
    process.exitCode = 1;
    return;
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  const expiresIn = Number(payload?.expires_in);
  if (!response.ok || typeof payload?.access_token !== 'string' || !payload.access_token || !Number.isFinite(expiresIn)) {
    console.error(`Daraja Sandbox OAuth verification failed (HTTP ${response.status}). Credentials and provider details were not printed.`);
    process.exitCode = 1;
    return;
  }

  console.log(`Daraja Sandbox OAuth verified (HTTP ${response.status}; token lifetime ${expiresIn} seconds). The access token was not printed or saved.`);
}

main().catch(() => {
  console.error('Daraja Sandbox OAuth verification failed unexpectedly. Sensitive request details were not printed.');
  process.exitCode = 1;
});
