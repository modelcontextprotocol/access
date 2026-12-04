import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.CATCH_ALL,
  description: 'Catch-all email group',
  google: { group: 'catch-all', isEmailGroup: true, allowExternalMembers: true },
  // Google only
  members: ['adamj@anthropic.com'],
} satisfies RoleDefinition;
