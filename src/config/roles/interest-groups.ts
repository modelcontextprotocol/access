import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.INTEREST_GROUPS,
  description: 'Interest Groups',
  // No parent team: groups must not inherit steering-committee repo permissions
  github: { team: 'interest-groups' },
  // No discord - organizational container
  members: ['chughtapan', 'tadasant'],
} satisfies RoleDefinition;
