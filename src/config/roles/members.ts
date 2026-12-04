import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.MEMBERS,
  description:
    'Members on the contributor ladder (https://modelcontextprotocol.io/community/contributor-ladder#member)',
  // No parent team: must not inherit steering-committee repo permissions.
  // Triage on core public repos is granted per repository in repoAccess.ts,
  // not via the all_repo_triage org role, which would include private repos.
  github: { team: 'members' },
  discord: { role: 'members (synced)' },
  members: [
    'aditya-scio',
    'daoluc',
    'degiorgio',
    'jeongukjae',
    'kziemski',
    'max-stytch',
    'nuzzles',
    'panyam',
    'pieterkas',
    'rreichel3',
    'tobi-oye',
    'vijaydeepsinha',
  ],
} satisfies RoleDefinition;
