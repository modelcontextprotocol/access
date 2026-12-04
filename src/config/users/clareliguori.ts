import type { User } from '../users';

export default {
  github: 'clareliguori',
  githubUserId: 484245,
  email: 'liguori@amazon.com',
  discord: '1109135863843143700',
  firstName: 'Clare',
  lastName: 'Liguori',
  googleEmailPrefix: 'clare',
  // Google returns 400 on refresh of this user since 2026-10-05 (deploy runs
  // #289/#290); the account is active and managed outside Pulumi.
  existingGWSUser: true,
} satisfies User;
