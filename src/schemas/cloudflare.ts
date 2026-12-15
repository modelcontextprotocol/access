import { z } from 'zod';
import { nonempty, roleIdSchema } from './common';

// Existing direct GitHub-team Access policy. No arbitrary provider rules.
export const accessPolicySchema = z.strictObject({
  id: nonempty,
  description: nonempty,
  cloudflarePolicyName: nonempty,
  cloudflarePolicyId: z.uuid().optional(),
  roles: z.array(roleIdSchema).min(1),
});

export type AccessPolicyConfig = z.infer<typeof accessPolicySchema>;
