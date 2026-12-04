import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.FINANCIAL_SERVICES_IG,
  description: 'Financial Services Interest Group',
  github: { team: 'ig-financial-services', parent: ROLE_IDS.INTEREST_GROUPS },
  discord: { role: 'financial services interest group (synced)' },
  members: ['dend', 'dsp', 'kziemski', 'localden', 'pederhp', 'sambhav', 'vinoo999'],
} satisfies RoleDefinition;
