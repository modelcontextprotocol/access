import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.AUTH_IG,
  description: 'Auth Interest Group',
  discord: { role: 'auth interest group (synced)' },
  // Discord only - separate from AUTH_MAINTAINERS which is GitHub
  members: ['aaronpk', 'd-mcadams', 'pcarleton'],
} satisfies RoleDefinition;
