import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.PRIMITIVE_GROUPING_IG,
  description: 'Primitive Grouping Interest Group',
  github: { team: 'primitive-grouping-ig', parent: ROLE_IDS.INTEREST_GROUPS },
  discord: { role: 'primitive grouping interest group (synced)' },
  members: ['chughtapan', 'cliffhall', 'sammorrowdrums'],
} satisfies RoleDefinition;
