import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.STEERING_COMMITTEE,
  description: 'MCP Steering Committee',
  github: { team: 'steering-committee' },
  // No discord - this is a GitHub-only organizational container
  members: [],
} satisfies RoleDefinition;
