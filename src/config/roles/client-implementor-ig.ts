import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.CLIENT_IMPLEMENTOR_IG,
  description: 'Client Implementor Interest Group',
  discord: { role: 'client implementor interest group (synced)' },
  // Discord only
  members: [],
} satisfies RoleDefinition;
