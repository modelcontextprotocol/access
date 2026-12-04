import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.REFERENCE_SERVERS_MAINTAINERS,
  description: 'Reference servers maintainers',
  github: { team: 'reference-servers-maintainers' },
  discord: { role: 'reference servers maintainers (synced)' },
  provisionUser: true,
  members: ['cliffhall', 'olaservo'],
} satisfies RoleDefinition;
