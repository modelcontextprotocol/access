import { z } from 'zod';
import { ROLE_IDS, type RoleId } from '../config/roleIds';

export const nonempty = z.string().min(1).max(1024);
export const userIdSchema = z
  .string()
  .regex(/^[a-z0-9][a-z0-9@._+-]*$/)
  .max(200);
export const roleIdSchema = z.custom<RoleId>(
  (value) => typeof value === 'string' && Object.values(ROLE_IDS).includes(value as RoleId)
);
export const snowflakeSchema = z.string().regex(/^\d{17,20}$/);

export const ownersSchema = z.strictObject({
  users: z.array(userIdSchema).optional(),
  roles: z.array(roleIdSchema).optional(),
});
export type OwnersConfig = z.infer<typeof ownersSchema>;
