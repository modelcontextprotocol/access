import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.ADMINISTRATORS,
  description: 'Discord server administrators',
  discord: { role: 'administrators (synced)' },
  // Discord only - no GitHub equivalent
  members: ['dend', 'localden', 'pcarleton', 'tadasant'],
} satisfies RoleDefinition;
