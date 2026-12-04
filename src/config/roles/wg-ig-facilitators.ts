import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.WG_IG_FACILITATORS,
  description: 'Working Group and Interest Group facilitators with calendar access',
  discord: { role: 'wg/ig facilitators (synced)' },
  // Discord only - grants meet.modelcontextprotocol.io calendar access
  provisionUser: true,
  members: [
    'chughtapan',
    'danieltemesgen',
    'emlauber',
    'jeongukjae',
    'mattzcarey',
    'nbarbettini',
    'rreichel3',
    'sammorrowdrums',
    'sarahnovotny',
  ],
} satisfies RoleDefinition;
