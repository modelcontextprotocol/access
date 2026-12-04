import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.SERVICE_ACCOUNTS,
  description: 'Service accounts with a Google Workspace user only (no GitHub or Discord)',
  provisionUser: true,
  // No github/discord/google config - exists solely to provision GWS user accounts
  members: ['claude'],
} satisfies RoleDefinition;
