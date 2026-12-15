import { z } from 'zod';
import { nonempty, roleIdSchema, userIdSchema } from './common';

export const repositoryPermissionSchema = z.enum(['pull', 'triage', 'push', 'maintain', 'admin']);

// Only the settings supported by the existing Pulumi adapter.
export const repositorySettingsSchema = z.strictObject({
  description: nonempty,
  visibility: z.enum(['public', 'private']).optional(),
  homepage: nonempty.optional(),
  topics: z.array(nonempty).optional(),
  template: nonempty.optional(),
});

// Future access.toml: stable roster IDs, not provider-specific logins or slugs.
export const repositoryAccessSchema = z.strictObject({
  roles: z.record(roleIdSchema, repositoryPermissionSchema).optional(),
  users: z.record(userIdSchema, repositoryPermissionSchema).optional(),
});

export const orgRoleNameSchema = z.enum([
  'all_repo_read',
  'all_repo_triage',
  'all_repo_write',
  'all_repo_maintain',
  'all_repo_admin',
  'security_manager',
]);

// Shape only; organization-wide assignments remain centrally controlled.
export const orgRoleAssignmentSchema = z.strictObject({
  team: nonempty,
  role: orgRoleNameSchema,
});

export type RepositorySettingsConfig = z.infer<typeof repositorySettingsSchema>;
export type RepositoryAccessConfig = z.infer<typeof repositoryAccessSchema>;
export type OrgRoleAssignmentConfig = z.infer<typeof orgRoleAssignmentSchema>;
