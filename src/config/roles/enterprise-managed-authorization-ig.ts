import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.ENTERPRISE_MANAGED_AUTHORIZATION_IG,
  description: 'Enterprise-Managed Authorization Interest Group',
  discord: { role: 'enterprise-managed authorization interest group (synced)' },
  // Discord only
  members: ['aaronpk', 'pcarleton'],
} satisfies RoleDefinition;
