import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.SDK_WG,
  description: 'SDK Working Group',
  github: { team: 'sdk-wg', parent: ROLE_IDS.WORKING_GROUPS },
  discord: { role: 'sdk working group (synced)' },
  members: ['morabbin', 'morabijn'],
} satisfies RoleDefinition;
