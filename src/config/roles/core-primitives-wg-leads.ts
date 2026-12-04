import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.CORE_PRIMITIVES_WG_LEADS,
  description: 'Core Primitives Working Group leads',
  github: { team: 'core-primitives-wg-leads', parent: ROLE_IDS.CORE_PRIMITIVE_WG },
  members: ['dsp-ant', 'kurtisvg'],
} satisfies RoleDefinition;
