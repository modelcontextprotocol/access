import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.ANTITRUST,
  description: 'Antitrust compliance contacts',
  google: { group: 'antitrust', isEmailGroup: true, allowExternalMembers: true },
  // Google only
  members: ['davideramian@anthropic.com', 'davidsp@anthropic.com', 'mattsamuels@anthropic.com'],
} satisfies RoleDefinition;
