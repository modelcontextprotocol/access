import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.TOOL_ANNOTATIONS_IG,
  description: 'Tool Annotations Interest Group',
  github: { team: 'tool-annotations-ig', parent: ROLE_IDS.INTEREST_GROUPS },
  discord: { role: 'tool annotations interest group (synced)' },
  members: ['mattzcarey', 'rreichel3', 'sammorrowdrums'],
} satisfies RoleDefinition;
