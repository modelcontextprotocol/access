import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.MCP_APPS_WG,
  description: 'MCP Apps Working Group',
  github: { team: 'mcp-apps-wg', parent: ROLE_IDS.WORKING_GROUPS },
  discord: { role: 'mcp apps working group (synced)' },
  members: ['idosal', 'liady', 'ochafik'],
} satisfies RoleDefinition;
