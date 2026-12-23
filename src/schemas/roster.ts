import { z } from 'zod';
import { isDiscordRolePermission, type DiscordRolePermission } from '../config/discordPermissions';

import { nonempty, roleIdSchema, userIdSchema } from './common';

export { userIdSchema } from './common';
const optionalString = nonempty.optional();
const githubUserId = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);

export const userSchema = z.strictObject({
  github: optionalString,
  githubUserId: githubUserId.optional(),
  additionalSsoGithubUserId: githubUserId.optional(),
  discord: z.string().regex(/^\d+$/).max(32).optional(),
  email: optionalString,
  npm: optionalString,
  pypi: optionalString,
  firstName: optionalString,
  lastName: optionalString,
  googleEmailPrefix: optionalString,
  existingGWSUser: z.boolean().optional(),
  skipGoogleUserProvisioning: z.boolean().optional(),
});

export const roleSchema = z.strictObject({
  description: nonempty,
  github: z.strictObject({ team: nonempty, children: z.array(roleIdSchema).optional() }).optional(),
  discord: z
    .strictObject({
      role: nonempty,
      permissions: z
        .array(
          z.custom<DiscordRolePermission>(
            (value) => typeof value === 'string' && isDiscordRolePermission(value)
          )
        )
        .optional(),
    })
    .optional(),
  google: z
    .strictObject({
      group: nonempty,
      isEmailGroup: z.boolean().optional(),
      allowExternalMembers: z.boolean().optional(),
    })
    .optional(),
  provisionUser: z.boolean().optional(),
  discordImplies: z.array(roleIdSchema).optional(),
});

export const membersSchema = z.strictObject({ members: z.array(userIdSchema) });
export type User = z.infer<typeof userSchema>;
export type RoleConfig = z.infer<typeof roleSchema>;
