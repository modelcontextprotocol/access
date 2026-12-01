// Moves a Google Workspace account between organizational units through the Admin SDK
// Directory API. Used by the WorkspaceUserOrgUnit dynamic resource in src/google.ts, which
// keeps Workspace SSO members in the GitHub SSO OU. The googleworkspace provider can't do
// this for accounts it doesn't manage (`existingGWSUser`), so this calls the API directly
// with the same service account the provider uses.
import * as crypto from 'crypto';

const DIRECTORY_USER_SCOPE = 'https://www.googleapis.com/auth/admin.directory.user';
const DIRECTORY_API_BASE = 'https://admin.googleapis.com/admin/directory/v1';
const DEFAULT_TOKEN_URI = 'https://oauth2.googleapis.com/token';

interface ServiceAccountKey {
  client_email: string;
  private_key: string;
  token_uri?: string;
}

function base64Url(value: string | Buffer): string {
  return Buffer.from(value).toString('base64url');
}

/** Signed JWT a service account exchanges for an access token (RFC 7523). */
export function buildServiceAccountAssertion(key: ServiceAccountKey, nowSeconds: number): string {
  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = base64Url(
    JSON.stringify({
      iss: key.client_email,
      scope: DIRECTORY_USER_SCOPE,
      aud: key.token_uri ?? DEFAULT_TOKEN_URI,
      iat: nowSeconds,
      exp: nowSeconds + 600,
    })
  );
  const signature = crypto
    .createSign('RSA-SHA256')
    .update(`${header}.${claims}`)
    .sign(key.private_key);
  return `${header}.${claims}.${base64Url(signature)}`;
}

// Errors from this file end up in the deploy log. None of them include the key, the signed
// assertion or the access token: JSON.parse and OpenSSL errors can quote their input, so
// both are replaced with a fixed message, and token responses are never echoed.
function parseServiceAccountKey(credentials: string): ServiceAccountKey {
  try {
    const key = JSON.parse(credentials) as ServiceAccountKey;
    if (typeof key.client_email === 'string' && typeof key.private_key === 'string') return key;
  } catch {
    // fall through to the fixed message
  }
  throw new Error('googleworkspace:credentials is not a service account key');
}

async function getAccessToken(credentials: string): Promise<string> {
  const key = parseServiceAccountKey(credentials);
  let assertion: string;
  try {
    assertion = buildServiceAccountAssertion(key, Math.floor(Date.now() / 1000));
  } catch {
    throw new Error('Could not sign with the googleworkspace:credentials private key');
  }
  const response = await fetch(key.token_uri ?? DEFAULT_TOKEN_URI, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });
  if (!response.ok) {
    throw new Error(`Google token request failed with ${response.status}`);
  }
  return ((await response.json()) as { access_token: string }).access_token;
}

/** The account's current OU path, or undefined if the account doesn't exist. */
export async function getUserOrgUnitPath(
  credentials: string,
  email: string
): Promise<string | undefined> {
  const token = await getAccessToken(credentials);
  const response = await fetch(
    `${DIRECTORY_API_BASE}/users/${encodeURIComponent(email)}?fields=orgUnitPath`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (response.status === 404) return undefined;
  if (!response.ok) {
    throw new Error(`Reading ${email} failed with ${response.status}: ${await response.text()}`);
  }
  return ((await response.json()) as { orgUnitPath: string }).orgUnitPath;
}

async function setUserOrgUnitPath(
  credentials: string,
  email: string,
  orgUnitPath: string
): Promise<void> {
  const token = await getAccessToken(credentials);
  const response = await fetch(`${DIRECTORY_API_BASE}/users/${encodeURIComponent(email)}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ orgUnitPath }),
  });
  if (!response.ok) {
    throw new Error(
      `Moving ${email} to ${orgUnitPath} failed with ${response.status}: ${await response.text()}`
    );
  }
}

/**
 * Put the account in `orgUnitPath` and return the OU to restore it to later: the one it
 * was in, or `fallbackOrgUnitPath` if it was already in `orgUnitPath`.
 */
export async function moveUserToOrgUnit(
  credentials: string,
  email: string,
  orgUnitPath: string,
  fallbackOrgUnitPath: string
): Promise<string> {
  const current = await getUserOrgUnitPath(credentials, email);
  if (current === undefined) {
    throw new Error(`${email} doesn't exist in Google Workspace`);
  }
  if (current === orgUnitPath) return fallbackOrgUnitPath;
  await setUserOrgUnitPath(credentials, email, orgUnitPath);
  return current;
}

/**
 * Move the account from `orgUnitPath` back to `previousOrgUnitPath`. Does nothing if the
 * account is gone or an admin has already moved it somewhere else.
 */
export async function restoreUserOrgUnit(
  credentials: string,
  email: string,
  orgUnitPath: string,
  previousOrgUnitPath: string
): Promise<void> {
  const current = await getUserOrgUnitPath(credentials, email);
  if (current !== orgUnitPath) return;
  await setUserOrgUnitPath(credentials, email, previousOrgUnitPath);
}
