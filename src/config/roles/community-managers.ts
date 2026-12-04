import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.COMMUNITY_MANAGERS,
  description: 'Discord community managers',
  discord: { role: 'community managers (synced)' },
  // Discord only - no GitHub equivalent
  members: [
    'cliffhall',
    'evalstate',
    'jonathanhefner',
    'macoughl',
    'olaservo',
    'pederhp',
    'tadasant',
  ],
} satisfies RoleDefinition;
