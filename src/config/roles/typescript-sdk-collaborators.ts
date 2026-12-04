import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.TYPESCRIPT_SDK_COLLABORATORS,
  description: 'TypeScript SDK collaborators',
  // No parent team: must not inherit typescript-sdk's admin on typescript-sdk
  github: { team: 'typescript-sdk-collaborators' },
  discordImplies: [ROLE_IDS.TYPESCRIPT_SDK],
  provisionUser: true,
  members: ['maxisbey', 'poteat'],
} satisfies RoleDefinition;
