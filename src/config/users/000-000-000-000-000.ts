import type { User } from '../users';

export default {
  github: '000-000-000-000-000',
  githubUserId: 143567668,
  discord: '1360717264051241071',
  firstName: 'Nick',
  lastName: 'Aldridge',
  googleEmailPrefix: 'nick',
  // Account predates emeritus status and is kept; must be removed from
  // Pulumi state (not destroyed) before this flag change is deployed
  existingGWSUser: true,
  // Emeritus core maintainer
} satisfies User;
