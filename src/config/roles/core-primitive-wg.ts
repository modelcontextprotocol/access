import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.CORE_PRIMITIVE_WG,
  description: 'Core Primitive Working Group',
  github: { team: 'core-primitive-wg', parent: ROLE_IDS.WORKING_GROUPS },
  discord: { role: 'core primitive working group (synced)' },
  members: ['dsp-ant', 'kurtisvg'],
} satisfies RoleDefinition;
