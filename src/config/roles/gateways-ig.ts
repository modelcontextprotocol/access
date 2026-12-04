import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.GATEWAYS_IG,
  description: 'Gateways Interest Group',
  // No GitHub role yet
  discord: { role: 'gateways interest group (synced)' },
  members: [],
} satisfies RoleDefinition;
