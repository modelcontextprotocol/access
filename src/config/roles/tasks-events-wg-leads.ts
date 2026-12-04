import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.TASKS_EVENTS_WG_LEADS,
  description: 'Tasks and Events Working Group leads',
  github: { team: 'tasks-events-wg-leads', parent: ROLE_IDS.TASKS_EVENTS_WG },
  members: ['caitiem20', 'clareliguori', 'lucabutboring', 'pja-ant', 'poita'],
} satisfies RoleDefinition;
