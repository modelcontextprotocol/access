import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.AGENTS_IG,
  description: 'Agents Interest Group',
  github: { team: 'agents-ig', parent: ROLE_IDS.INTEREST_GROUPS },
  discord: { role: 'agents interest group (synced)' },
  members: ['dsp-ant', 'lucabutboring', 'pja-ant', 'poita'],
} satisfies RoleDefinition;
