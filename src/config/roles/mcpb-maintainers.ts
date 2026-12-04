import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.MCPB_MAINTAINERS,
  description: 'MCPB (Model Context Protocol Bundle) maintainers',
  github: { team: 'mcpb-maintainers', parent: ROLE_IDS.STEERING_COMMITTEE },
  // No discord role
  provisionUser: true,
  members: ['asklar', 'domdomegg', 'felixrieseberg', 'joan-anthropic', 'marshallofsound'],
} satisfies RoleDefinition;
