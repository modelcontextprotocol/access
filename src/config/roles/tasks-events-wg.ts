import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.TASKS_EVENTS_WG,
  description: 'Tasks and Events Working Group',
  github: { team: 'tasks-events-wg', parent: ROLE_IDS.WORKING_GROUPS },
  discord: { role: 'tasks & events working group (synced)' },
  members: ['caitiem20', 'clareliguori', 'lucabutboring', 'pja-ant', 'poita', 'tsarlandie-oai'],
} satisfies RoleDefinition;
