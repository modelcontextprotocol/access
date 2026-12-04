import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.TYPESCRIPT_SDK_AUTH,
  description: 'Code owners for auth in Typescript SDK',
  github: { team: 'typescript-sdk-auth', parent: ROLE_IDS.TYPESCRIPT_SDK },
  // GitHub only - for CODEOWNERS
  members: ['felixweinberger', 'ochafik', 'pcarleton'],
} satisfies RoleDefinition;
