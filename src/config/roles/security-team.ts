import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.SECURITY_TEAM,
  description: 'MCP Security Team: SDK security leads who coordinate advisories across SDKs',
  // Grants sign-in to securityroom.modelcontextprotocol.io via the Cloudflare Access
  // policy in accessPolicies.ts. Cloudflare matches direct team membership only, so
  // SDK security leads are added here explicitly rather than via sdk-maintainers.
  // No parent team: must not inherit steering-committee repo permissions.
  github: { team: 'security-team' },
  // GitHub only - grants no repository permissions by itself
  members: [
    'chr-hertel',
    'daleseo',
    'dend',
    'dsp',
    'dsp-ant',
    'felixweinberger',
    'guglielmo-san',
    'halter73',
    'kehrlann',
    'kkonstantinov',
    'kludex',
    'koic',
    'localden',
    'mattzcarey',
    'maxisbey',
    'ochafik',
    'pcarleton',
    'yarolegovich',
  ],
} satisfies RoleDefinition;
