import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.DOCS_MAINTAINERS,
  description: 'MCP docs maintainers',
  github: { team: 'docs-maintainers', parent: ROLE_IDS.STEERING_COMMITTEE },
  // No discord role for docs maintainers
  provisionUser: true,
  members: [
    'a-akimov',
    'cliffhall',
    'dend',
    'dsp',
    'dsp-ant',
    'evalstate',
    'jonathanhefner',
    'localden',
    'olaservo',
    'pcarleton',
    't3dotgg',
    'tzolov',
  ],
} satisfies RoleDefinition;
