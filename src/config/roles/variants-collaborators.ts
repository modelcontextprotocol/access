import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.VARIANTS_COLLABORATORS,
  description: 'Server variants extension collaborators',
  // No parent team: must not inherit access to other repositories
  github: { team: 'variants-collaborators' },
  members: ['degiorgio', 'sambhav', 'stevenrchen'],
} satisfies RoleDefinition;
