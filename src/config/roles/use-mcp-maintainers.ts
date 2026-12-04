import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.USE_MCP_MAINTAINERS,
  description: 'use-mcp maintainers',
  discord: { role: 'use-mcp maintainers (synced)' },
  // Discord only
  provisionUser: true,
  members: [],
} satisfies RoleDefinition;
