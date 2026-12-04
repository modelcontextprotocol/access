import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.AUTH_TOOL_SCOPES_WG,
  description: 'Auth Tool Scopes Working Group',
  github: { team: 'auth-wg-tool-scopes', parent: ROLE_IDS.WORKING_GROUPS },
  discord: { role: 'auth tool scopes working group (synced)' },
  members: [],
} satisfies RoleDefinition;
