import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.RELEASE_MANAGERS,
  description: 'Release managers',
  discord: { role: 'release managers (synced)' },
  // Discord only - no GitHub equivalent
  members: ['dend', 'localden', 'lucabutboring'],
} satisfies RoleDefinition;
