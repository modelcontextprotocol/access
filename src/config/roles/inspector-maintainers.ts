import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.INSPECTOR_MAINTAINERS,
  description: 'MCP Inspector maintainers',
  github: { team: 'inspector-maintainers', parent: ROLE_IDS.STEERING_COMMITTEE },
  discord: { role: 'inspector maintainers (synced)' },
  provisionUser: true,
  members: ['bobdickinson', 'cliffhall', 'kkonstantinov', 'olaservo'],
} satisfies RoleDefinition;
