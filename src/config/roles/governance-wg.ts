import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.GOVERNANCE_WG,
  description: 'Governance Working Group',
  github: { team: 'governance-wg', parent: ROLE_IDS.WORKING_GROUPS },
  discord: { role: 'governance working group (synced)' },
  members: ['kziemski', 'linsun', 'pederhp', 'sarahnovotny', 'schlpbch'],
} satisfies RoleDefinition;
