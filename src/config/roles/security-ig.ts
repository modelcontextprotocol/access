import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.SECURITY_IG,
  description: 'Security Interest Group',
  github: { team: 'security-ig', parent: ROLE_IDS.INTEREST_GROUPS },
  // No synced Discord role yet, see the #security-ig channel
  members: [
    'an-dustin',
    'dend',
    'dsp',
    'felixweinberger',
    'jenn-newton',
    'localden',
    'og-ant',
    'pcarleton',
    'petery-ant',
  ],
} satisfies RoleDefinition;
