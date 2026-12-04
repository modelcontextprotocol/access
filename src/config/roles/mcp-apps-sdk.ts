import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.MCP_APPS_SDK,
  description: 'Official MCP Apps SDK maintainers',
  github: { team: 'mcp-apps-sdk', parent: ROLE_IDS.SDK_MAINTAINERS },
  // No Discord channel/role yet: #mcp-apps-sdk-dev in the future
  members: ['antonpk1', 'idosal', 'jonathanhefner', 'liady', 'ochafik'],
} satisfies RoleDefinition;
