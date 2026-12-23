// GitHub sign-in for Google Workspace via a Cloudflare Access SAML app (src/cloudflare.ts).
// See README.md "GitHub sign-in for Google Workspace".
import { GITHUB_ORG } from './accessPolicies';
import { ROLE_IDS } from './roleIds';
import { buildRoleLookup } from './roles';
import { MEMBERS } from './users';
import { isProvisionedGoogleUser, resolveGoogleMemberEmail, type Member } from './utils';

/** NameID for anyone not mapped; `.invalid` (RFC 2606) is never a Workspace account. */
export const UNMAPPED_NAME_ID = 'unmapped@access.invalid';

/**
 * Replaces Access's default attributes (every GitHub group, which can exceed Google's
 * 2 kB limit). Google uses the NameID alone, but the SAML schema requires an
 * AttributeStatement to hold at least one attribute, so send one constant.
 */
export const SAML_ATTRIBUTE_TRANSFORM = '{"source": "cloudflare-access"}';

// nicknotfun signs in. The mailbox and its core-maintainers group stay on nickcoai.
const mailboxOwnerByLogin = new Map([[12446413, 142361983]]);

/** `githubUserId -> Workspace email` for members of the Workspace SSO team; throws on bad config. */
export function getWorkspaceSsoTable(members: readonly Member[] = MEMBERS): Record<string, string> {
  const table: Record<string, string> = {};
  const roles = buildRoleLookup();
  for (const m of members.filter((m) => m.memberOf.includes(ROLE_IDS.WORKSPACE_SSO))) {
    const who = `Workspace SSO: "${m.github ?? m.googleEmailPrefix}"`;
    const id = m.githubUserId ?? 0;
    if (!Number.isSafeInteger(id) || id <= 0 || String(id) in table) {
      throw new Error(`${who} needs a unique positive githubUserId`);
    }
    const ownerId = mailboxOwnerByLogin.get(id);
    const owner = ownerId ? members.find((user) => user.githubUserId === ownerId) : m;
    if (!m.github || !owner || !isProvisionedGoogleUser(owner, roles)) {
      throw new Error(`${who} needs a GitHub login and a provisioned Google account`);
    }
    if (owner !== m && (m.googleEmailPrefix || owner.memberOf.includes(ROLE_IDS.WORKSPACE_SSO))) {
      throw new Error(`${who} needs exactly one login per mailbox`);
    }
    if (!/^[a-z0-9][a-z0-9._-]*$/.test(owner.googleEmailPrefix!)) {
      throw new Error(`${who} has an invalid googleEmailPrefix`);
    }
    table[String(id)] = resolveGoogleMemberEmail(owner)!;
  }
  return table;
}

/**
 * JSONata NameID transform. Cloudflare evaluates it against `{id, name, email, groups}`
 * only: `id` is the numeric GitHub user ID and `groups[].name` the GitHub orgs. The
 * input has no `idp` field (verified live), so the Access policy's login-method rule enforces GitHub.
 * Unmapped inputs evaluate to UNMAPPED_NAME_ID. Literals are JSON-encoded, so config can't inject JSONata.
 */
export function buildNameIdTransform(table: Record<string, string>): string {
  return `(
  $allowed := ${JSON.stringify(GITHUB_ORG)} in groups.name and $type(id) in ["number", "string"];
  $email := $allowed ? $lookup(${JSON.stringify(table)}, $string(id));
  $type($email) = "string" ? $email : ${JSON.stringify(UNMAPPED_NAME_ID)}
)`;
}

/** Bootstrap without a Google destination until the modern profile supplies both SP values. */
export function googleSamlProfile(spEntityId?: string, consumerServiceUrl?: string) {
  if (spEntityId === undefined && consumerServiceUrl === undefined) {
    return {
      spEntityId: 'https://access.invalid/sp',
      consumerServiceUrl: 'https://access.invalid/acs',
    };
  }
  const entityId = spEntityId?.trim();
  const acs = consumerServiceUrl && new URL(consumerServiceUrl);
  if (
    !entityId ||
    /^google\.com(?:\/|$)/i.test(entityId) ||
    !acs ||
    acs.origin !== 'https://accounts.google.com' ||
    !acs.pathname.startsWith('/samlrp/')
  ) {
    throw new Error('Set both SP values from the modern Google SAML profile in the Admin console');
  }
  return { spEntityId, consumerServiceUrl: acs.href };
}
