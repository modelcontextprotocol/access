import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.WORKING_GROUPS,
  description: 'MCP Working Groups',
  // No parent team: groups must not inherit steering-committee repo permissions
  github: { team: 'working-groups' },
  // No discord - organizational container
  // Covers all working groups via github.parent (e.g. transport-wg, tasks-events-wg)
  provisionUser: true,
  members: ['cliffhall', 'idosal', 'liady', 'lucabutboring', 'olaservo', 'tadasant'],
} satisfies RoleDefinition;
